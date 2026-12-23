export const VENDOR_STATUS_META = {
  considering: {
    value: "considering",
    labelVi: "Đang cân nhắc",
    labelEn: "Considering",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
    dotClass: "bg-stone-400",
  },
  contacted: {
    value: "contacted",
    labelVi: "Đã liên hệ / Báo giá",
    labelEn: "Contacted / Quoted",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    dotClass: "bg-sky-500",
  },
  booked: {
    value: "booked",
    labelVi: "Đã chốt / Đặt cọc",
    labelEn: "Booked / Deposited",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
    dotClass: "bg-indigo-500",
  },
  completed: {
    value: "completed",
    labelVi: "Hoàn thành",
    labelEn: "Completed",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dotClass: "bg-emerald-500",
  },
  cancelled: {
    value: "cancelled",
    labelVi: "Đã hủy",
    labelEn: "Cancelled",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    dotClass: "bg-rose-500",
  },
};

export const VENDOR_STATUS_LIST = Object.values(VENDOR_STATUS_META);

export const CONTRACT_STATUS_META = {
  draft: {
    value: "draft",
    labelVi: "Bản nháp",
    labelEn: "Draft",
    badgeClass: "bg-stone-100 text-stone-700 border-stone-200",
  },
  negotiating: {
    value: "negotiating",
    labelVi: "Đang thương lượng",
    labelEn: "Negotiating",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  signed: {
    value: "signed",
    labelVi: "Đã ký hợp đồng",
    labelEn: "Signed",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  completed: {
    value: "completed",
    labelVi: "Đã nghiệm thu",
    labelEn: "Completed",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  cancelled: {
    value: "cancelled",
    labelVi: "Đã hủy",
    labelEn: "Cancelled",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export const CONTRACT_STATUS_LIST = Object.values(CONTRACT_STATUS_META);

export const PAYMENT_STATUS_META = {
  unpaid: {
    value: "unpaid",
    labelVi: "Chưa thanh toán",
    labelEn: "Unpaid",
    badgeClass: "bg-stone-100 text-stone-600 border-stone-200",
  },
  deposit: {
    value: "deposit",
    labelVi: "Đã đặt cọc",
    labelEn: "Deposited",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  paid: {
    value: "paid",
    labelVi: "Đã thanh toán đủ",
    labelEn: "Paid in Full",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
};

export const URGENCY_META = {
  overdue: {
    labelVi: "Quá hạn",
    labelEn: "Overdue",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    cardClass: "border-rose-200 bg-rose-50/70",
  },
  due_today: {
    labelVi: "Đến hạn hôm nay",
    labelEn: "Due Today",
    badgeClass: "bg-rose-100 text-rose-700 border-rose-200",
    cardClass: "border-rose-200 bg-rose-50/50",
  },
  urgent: {
    labelVi: "Gấp (≤ 3 ngày)",
    labelEn: "Urgent (≤ 3d)",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    cardClass: "border-amber-200 bg-amber-50/60",
  },
  upcoming: {
    labelVi: "Sắp tới",
    labelEn: "Upcoming",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    cardClass: "border-sky-200 bg-sky-50/40",
  },
};

export const CATEGORY_ICON_OPTIONS = [
  { value: "utensils", labelVi: "Nhà hàng / Tiệc", labelEn: "Venue / Dining" },
  { value: "camera", labelVi: "Studio / Chụp ảnh", labelEn: "Photo / Video" },
  { value: "shirt", labelVi: "Váy cưới / Trang điểm", labelEn: "Attire / Makeup" },
  { value: "sparkles", labelVi: "Trang trí / Hoa cưới", labelEn: "Decor / Florist" },
  { value: "music", labelVi: "MC / Âm thanh", labelEn: "MC / Music" },
  { value: "car", labelVi: "Xe hoa / Di chuyển", labelEn: "Wedding Car" },
  { value: "mail", labelVi: "Thiệp / Quà cảm ơn", labelEn: "Stationery" },
  { value: "gem", labelVi: "Nhẫn / Sính lễ", labelEn: "Jewelry / Gifts" },
  { value: "briefcase", labelVi: "Dịch vụ khác", labelEn: "Other Service" },
];

export const CATEGORY_NAME_EN_MAP = {
  "Nhà hàng & Tiệc cưới": "Venue & Banquet",
  "Trang trí & Hoa cưới": "Decor & Florist",
  "Chụp ảnh & Quay phim": "Studio & Videography",
  "Trang phục & Trang điểm": "Bridal Attire & Makeup",
  "Âm thanh, Ánh sáng & MC": "Sound, Lighting & MC",
  "Thiệp cưới & Quà cảm ơn": "Invitations & Favors",
  "Xe hoa & Di chuyển": "Wedding Car & Transport",
  "Nhẫn cưới & Sính lễ": "Rings & Ceremonial Gifts",
};

export function getCategoryDisplayName(name, isEnglish = false) {
  if (!name) return isEnglish ? "Uncategorized" : "Chưa phân loại";
  if (isEnglish && CATEGORY_NAME_EN_MAP[name]) {
    return CATEGORY_NAME_EN_MAP[name];
  }
  return name;
}

export function formatVendorDate(value, isEnglish = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function formatDueCountdown(daysUntilDue, isEnglish = false) {
  if (daysUntilDue === null || daysUntilDue === undefined) return "—";
  if (daysUntilDue < 0) {
    const overdue = Math.abs(daysUntilDue);
    return isEnglish ? `${overdue}d overdue` : `Quá hạn ${overdue} ngày`;
  }
  if (daysUntilDue === 0) {
    return isEnglish ? "Due today" : "Hôm nay";
  }
  return isEnglish ? `In ${daysUntilDue}d` : `Còn ${daysUntilDue} ngày`;
}
