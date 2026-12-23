export const RECIPIENT_GROUPS = [
  {
    id: "missing",
    label: "Khách chưa có SĐT & Địa chỉ",
    labelEn: "Guests missing phone & address",
    count: 0,
  },
  {
    id: "all",
    label: "Toàn bộ danh sách khách mời",
    labelEn: "All guests",
    count: 0,
  },
  {
    id: "friends",
    label: "Nhóm Bạn bè & Đồng nghiệp",
    labelEn: "Friends & Colleagues",
    count: 0,
  },
  {
    id: "family",
    label: "Họ hàng & Người thân ở xa",
    labelEn: "Relatives & Out-of-town Family",
    count: 0,
  },
];

export const DEFAULT_FIELDS = [
  {
    key: "name",
    label: "Họ và tên khách mời",
    labelEn: "Guest full name",
    required: true,
    enabled: true,
    desc: "Bắt buộc để in lên bao thư thiệp cưới",
    descEn: "Required for printing on wedding invitation envelopes",
  },
  {
    key: "phone",
    label: "Số điện thoại di động",
    labelEn: "Mobile phone number",
    required: true,
    enabled: true,
    desc: "Gửi SMS nhắc ngày cưới & liên hệ giao thiệp",
    descEn: "Send wedding SMS reminders & coordinate invitation delivery",
  },
  {
    key: "address",
    label: "Địa chỉ nhận thiệp giấy tận nơi",
    labelEn: "Mailing address for paper invitations",
    required: false,
    enabled: true,
    desc: "Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành",
    descEn: "Street address, ward/district, city/province",
  },
  {
    key: "email",
    label: "Địa chỉ Email",
    labelEn: "Email address",
    required: false,
    enabled: true,
    desc: "Gửi thiệp điện tử (E-invitation) có tương tác",
    descEn: "Send interactive digital invitations (E-invitations)",
  },
  {
    key: "companions",
    label: "Số lượng người đi cùng dự kiến",
    labelEn: "Expected accompanying guests",
    required: false,
    enabled: true,
    desc: "Giúp cô dâu chú rể sắp xếp chỗ ngồi chu đáo",
    descEn: "Helps the bride and groom plan seating thoughtfully",
  },
  {
    key: "wishes",
    label: "Lời chúc mừng gửi đến đôi uyên ương",
    labelEn: "Wedding wishes for the couple",
    required: false,
    enabled: true,
    desc: "Lưu giữ kỷ niệm và hiển thị tại bàn tiệc",
    descEn: "Saved as keepsakes and displayed at the reception",
  },
];

export const INITIAL_SUBMISSIONS = [];

export const DEFAULT_CONTACT_COPY = {
  legacySubjectVi:
    "Chia sẻ thông tin nhận thiệp cưới của Trần Thanh Khang & Mai Khanh",
  bodyVi:
    "Chào bạn! Tụi mình sắp tổ chức lễ cưới và rất mong có đầy đủ số điện thoại, địa chỉ của bạn để gửi thiệp mời chu đáo nhất. Nhờ bạn dành 1 phút bấm vào link bên dưới để điền nhanh giúp tụi mình nhé!",
  bodyEn:
    "Hi there! We are getting married soon and would love to collect your phone number and mailing address so we can send your wedding invitation. Please take 1 minute to click the link below and share your contact details!",
  buttonTextVi: "Điền thông tin nhận thiệp cưới",
  buttonTextEn: "Share Your Contact Details",
  formCoverNoteVi:
    "Sự hiện diện của bạn là niềm vinh hạnh lớn nhất của gia đình chúng mình. Vui lòng cập nhật thông tin liên hệ để nhận thiệp mời trang trọng.",
  legacyFormCoverNoteVi:
    "Sự hiện diện của bạn là niềm hạnh phúc lớn nhất của gia đình chúng mình.",
  formCoverNoteEn:
    "Your presence is the greatest honor to our families. Please share your contact information so we can send your formal wedding invitation.",
};

const DEFAULT_FIELDS_BY_KEY = Object.fromEntries(
  DEFAULT_FIELDS.map((field) => [field.key, field])
);

const SUBMISSION_STATUS_MAP = {
  "Đã đồng bộ": { vi: "Đã đồng bộ", en: "Synced" },
  Synced: { vi: "Đã đồng bộ", en: "Synced" },
  "Đã lưu": { vi: "Đã lưu", en: "Saved" },
  Saved: { vi: "Đã lưu", en: "Saved" },
  "Hoàn tất": { vi: "Hoàn tất", en: "Completed" },
  Completed: { vi: "Hoàn tất", en: "Completed" },
  "Đã nhận": { vi: "Đã nhận", en: "Received" },
  Received: { vi: "Đã nhận", en: "Received" },
};

export function getLocalizedRecipientGroups(lang = "vi") {
  const isEnglish = lang === "en";
  return RECIPIENT_GROUPS.map((group) => ({
    ...group,
    label: isEnglish ? group.labelEn || group.label : group.label,
  }));
}

export function getLocalizedContactField(field, lang = "vi") {
  const isEnglish = lang === "en";
  const normalizedKey = field?.key === "fullName" ? "name" : field?.key;
  const preset = DEFAULT_FIELDS_BY_KEY[normalizedKey];
  const rawLabel = field?.label || "";
  const rawDesc = field?.desc || "";

  const isDefaultLabel =
    !rawLabel ||
    (preset && (rawLabel === preset.label || rawLabel === preset.labelEn));
  const isDefaultDesc =
    !rawDesc ||
    (preset && (rawDesc === preset.desc || rawDesc === preset.descEn));

  return {
    ...field,
    label:
      isDefaultLabel && preset
        ? isEnglish
          ? preset.labelEn
          : preset.label
        : isEnglish
          ? field?.labelEn || rawLabel
          : rawLabel,
    desc:
      isDefaultDesc && preset
        ? isEnglish
          ? preset.descEn
          : preset.desc
        : isEnglish
          ? field?.descEn || rawDesc
          : rawDesc,
  };
}

export function getLocalizedContactFields(fields = DEFAULT_FIELDS, lang = "vi") {
  const list = Array.isArray(fields) && fields.length > 0 ? fields : DEFAULT_FIELDS;
  return list.map((field) => getLocalizedContactField(field, lang));
}

export function resolveLocalizedDefaultText(
  rawValue,
  defaultVi,
  defaultEn,
  lang = "vi",
  legacyDefaults = []
) {
  const isEnglish = lang === "en";
  const targetDefault = isEnglish ? defaultEn : defaultVi;
  if (rawValue === undefined || rawValue === null) {
    return targetDefault;
  }
  const knownDefaults = [defaultVi, defaultEn, ...legacyDefaults];
  if (knownDefaults.includes(rawValue)) {
    return targetDefault;
  }
  return rawValue;
}

export function getLocalizedSubmissionStatus(status, lang = "vi") {
  const isEnglish = lang === "en";
  if (!status) {
    return isEnglish ? "Received" : "Đã nhận";
  }
  const mapped = SUBMISSION_STATUS_MAP[status];
  if (mapped) {
    return isEnglish ? mapped.en : mapped.vi;
  }
  return status;
}
