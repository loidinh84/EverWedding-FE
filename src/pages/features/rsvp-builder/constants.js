/**
 * Chuẩn hóa danh sách câu hỏi RSVP mặc định, tùy chọn khẩu phần và quy tắc kiểm tra dữ liệu
 * (đồng bộ theo EW-60 / EW-65 và BE guestDto.js, phoneValidator.js, publicWeddingService.js).
 */
export const INITIAL_QUESTIONS = [
  {
    id: "q1",
    fieldKey: "rsvp_status",
    title: "Quý khách / Bạn có thể đến chung vui cùng chúng mình không?",
    titleEn: "Will you be able to join our wedding celebration?",
    type: "Lựa chọn (Có / Không)",
    typeEn: "Single Choice (Yes / No)",
    required: true,
    active: true,
    desc: "Câu hỏi bắt buộc để xác định trạng thái tham dự chính thức và mở các câu hỏi phân nhánh bên dưới",
    descEn:
      "Required question to confirm official attendance and unlock conditional follow-up fields",
    followUps: [
      "Số lượng người đi cùng (0 – 10 người, không vượt hạn mức trên thiệp)",
      "Lựa chọn khẩu phần ăn (Món mặn / Món chay / Suất trẻ em) & ghi chú dị ứng",
      "Lời chúc phúc gửi đến Cô dâu & Chú rể",
    ],
    followUpsEn: [
      "Number of accompanying guests (0–10, within the invitation allowance)",
      "Meal preference (Standard / Vegetarian / Kids Meal) & allergy notes",
      "Warm wishes for the Bride & Groom",
    ],
  },
  {
    id: "q2",
    fieldKey: "companions",
    conditionalOn: { questionId: "q1", value: "attending" },
    title: "Số lượng người đi cùng bạn (không tính bản thân bạn)?",
    titleEn: "How many guests will accompany you (excluding yourself)?",
    type: "Số lượng (0 - 10 người)",
    typeEn: "Number (0 - 10 guests)",
    required: true,
    active: true,
    desc: "Giúp sảnh tiệc chuẩn bị đủ ghế ngồi và quà cảm ơn (tổng suất = 1 + số người đi cùng)",
    descEn:
      "Helps us arrange seating and wedding favors (total seats = 1 + accompanying guests)",
    followUps: [],
    followUpsEn: [],
  },
  {
    id: "q3",
    fieldKey: "dietary_note",
    conditionalOn: { questionId: "q1", value: "attending" },
    title: "Lựa chọn khẩu phần ăn & lưu ý dị ứng thực phẩm",
    titleEn: "Meal preference & dietary / allergy notes",
    type: "Chọn món (Mặn / Chay / Trẻ em)",
    typeEn: "Meal Choice (Standard / Vegetarian / Kids)",
    required: false,
    active: true,
    desc: "Phục vụ thống kê tự động số suất ăn mặn, ăn chay, suất trẻ em và ghi chú dị ứng tối đa 255 ký tự",
    descEn:
      "Used to tally standard, vegetarian, and kids meals plus allergy notes (up to 255 characters)",
    followUps: [],
    followUpsEn: [],
  },
  {
    id: "q4",
    fieldKey: "extra_event",
    conditionalOn: { questionId: "q1", value: "attending" },
    title:
      "Bạn có tham dự tiệc đón khách / lễ gia tiên hoặc cần hỗ trợ xe đưa đón – lưu trú không?",
    titleEn:
      "Will you join the welcome cocktail / family ceremony or need shuttle / hotel support?",
    type: "Lựa chọn (Có / Không)",
    typeEn: "Single Choice (Yes / No)",
    required: false,
    active: false,
    desc: "Tùy chọn tắt mặc định; phù hợp cho tiệc cưới điểm đến hoặc sự kiện có nhiều nghi lễ",
    descEn:
      "Disabled by default; ideal for destination weddings or multi-ceremony schedules",
    followUps: [],
    followUpsEn: [],
  },
  {
    id: "q5",
    fieldKey: "wish_message",
    title: "Lời chúc phúc gửi đến Cô dâu & Chú rể",
    titleEn: "Warm wishes for the Bride & Groom",
    type: "Văn bản nhiều dòng",
    typeEn: "Long Text",
    required: false,
    active: true,
    desc: "Luôn hiển thị cho cả khách tham dự và khách gửi lời chúc từ xa (tối đa 1.000 ký tự)",
    descEn:
      "Visible for both attending and remote guests so everyone can leave a blessing (up to 1,000 characters)",
    followUps: [],
    followUpsEn: [],
  },
];

export const INITIAL_ANSWERS = [];

export const RSVP_STATUS_OPTIONS = [
  {
    value: "pending",
    label: "Chờ phản hồi",
    labelEn: "Pending",
    shortLabel: "Chờ phản hồi",
    shortLabelEn: "Pending",
    badgeClass: "bg-stone-100 text-stone-700",
  },
  {
    value: "attending",
    label: "Vui vẻ nhận lời tham dự",
    labelEn: "Joyfully Attending",
    shortLabel: "Tham dự",
    shortLabelEn: "Attending",
    badgeClass: "bg-emerald-50 text-emerald-700",
  },
  {
    value: "declined",
    label: "Rất tiếc không thể tham dự",
    labelEn: "Regretfully Declining",
    shortLabel: "Từ chối",
    shortLabelEn: "Declined",
    badgeClass: "bg-rose-50 text-rose-700",
  },
];

export const RSVP_MEAL_OPTIONS = [
  {
    value: "Món mặn",
    label: "Món mặn",
    labelEn: "Standard Menu",
    category: "man",
  },
  {
    value: "Món chay",
    label: "Món chay",
    labelEn: "Vegetarian Menu",
    category: "chay",
  },
  {
    value: "Suất trẻ em",
    label: "Suất trẻ em",
    labelEn: "Kids Meal",
    category: "treem",
  },
];

export const RSVP_QUESTION_TYPES = [
  {
    value: "Lựa chọn (Có / Không)",
    label: "Lựa chọn (Có / Không)",
    labelEn: "Single Choice (Yes / No)",
  },
  {
    value: "Số lượng (0 - 10 người)",
    label: "Số lượng (0 - 10 người)",
    labelEn: "Number (0 - 10 guests)",
  },
  {
    value: "Chọn món (Mặn / Chay / Trẻ em)",
    label: "Chọn món (Mặn / Chay / Trẻ em)",
    labelEn: "Meal Choice (Standard / Vegetarian / Kids)",
  },
  {
    value: "Văn bản ngắn",
    label: "Văn bản ngắn",
    labelEn: "Short Text",
  },
  {
    value: "Văn bản nhiều dòng",
    label: "Văn bản nhiều dòng",
    labelEn: "Long Text",
  },
];

/**
 * Hằng số quy tắc kiểm tra dữ liệu RSVP & Import Excel đồng bộ với BE (EW-52 / EW-56 / EW-60).
 */
export const RSVP_VALIDATION_RULES = {
  NAME_MIN_LENGTH: 1,
  NAME_MAX_LENGTH: 100,
  MIN_COMPANIONS: 0,
  MAX_COMPANIONS: 10,
  MAX_ATTENDING_COUNT: 20,
  DIETARY_MAX_LENGTH: 255,
  EMAIL_MAX_LENGTH: 255,
  WISH_MAX_LENGTH: 1000,
  GROUP_NAME_MAX_LENGTH: 100,
  VN_PHONE_REGEX: /^0(3[2-9]|5[5689]|7[06-9]|8[1-9]|9\d)\d{7}$/,
  VN_INTL_PHONE_REGEX: /^\+84(3[2-9]|5[5689]|7[06-9]|8[1-9]|9\d)\d{7}$/,
  GENERAL_INTL_PHONE_REGEX: /^\+[1-9]\d{7,14}$/,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  EXCEL_MAX_FILE_SIZE_MB: 5,
  EXCEL_MAX_ROWS: 1000,
  EXCEL_ALLOWED_EXTENSIONS: [".xlsx", ".xls", ".csv"],
  DEDUP_PRIORITY: ["email", "phone", "full_name"],
};

export const RSVP_DEFAULT_SETTINGS = {
  isRsvpOpen: true,
  hasDeadline: false,
  rsvpDeadline: "",
  allowPlusOne: true,
  restrictToGuestList: false,
  requirePassword: false,
  rsvpPassword: "",
  thankYouMessage:
    "Cảm ơn bạn đã phản hồi! Sự hiện diện của bạn là niềm hạnh phúc lớn nhất của gia đình chúng mình.",
  thankYouMessageEn:
    "Thank you for your RSVP! Your presence is the greatest gift to our families.",
};

const INITIAL_QUESTIONS_BY_ID = Object.fromEntries(
  INITIAL_QUESTIONS.map((q) => [q.id, q])
);

const INITIAL_QUESTIONS_BY_FIELD_KEY = Object.fromEntries(
  INITIAL_QUESTIONS.filter((q) => q.fieldKey).map((q) => [q.fieldKey, q])
);

const QUESTION_TYPE_LABELS = {
  "Lựa chọn (Có / Không)": {
    vi: "Lựa chọn (Có / Không)",
    en: "Single Choice (Yes / No)",
  },
  "Single Choice (Yes / No)": {
    vi: "Lựa chọn (Có / Không)",
    en: "Single Choice (Yes / No)",
  },
  "Số lượng (0 - 10 người)": {
    vi: "Số lượng (0 - 10 người)",
    en: "Number (0 - 10 guests)",
  },
  "Number (0 - 10 guests)": {
    vi: "Số lượng (0 - 10 người)",
    en: "Number (0 - 10 guests)",
  },
  "Chọn món (Mặn / Chay / Trẻ em)": {
    vi: "Chọn món (Mặn / Chay / Trẻ em)",
    en: "Meal Choice (Standard / Vegetarian / Kids)",
  },
  "Meal Choice (Standard / Vegetarian / Kids)": {
    vi: "Chọn món (Mặn / Chay / Trẻ em)",
    en: "Meal Choice (Standard / Vegetarian / Kids)",
  },
  "Chọn thực đơn (Mặn / Chay)": {
    vi: "Chọn thực đơn (Mặn / Chay)",
    en: "Meal Choice (Standard / Vegetarian)",
  },
  "Meal Choice (Standard / Vegetarian)": {
    vi: "Chọn thực đơn (Mặn / Chay)",
    en: "Meal Choice (Standard / Vegetarian)",
  },
  "Số lượng người": {
    vi: "Số lượng người",
    en: "Guest Count",
  },
  "Guest Count": {
    vi: "Số lượng người",
    en: "Guest Count",
  },
  "Văn bản ngắn": {
    vi: "Văn bản ngắn",
    en: "Short Text",
  },
  "Short Text": {
    vi: "Văn bản ngắn",
    en: "Short Text",
  },
  "Văn bản nhiều dòng": {
    vi: "Văn bản nhiều dòng",
    en: "Long Text",
  },
  "Long Text": {
    vi: "Văn bản nhiều dòng",
    en: "Long Text",
  },
  "Điền văn bản tự do": {
    vi: "Điền văn bản tự do",
    en: "Free Text",
  },
  "Free Text": {
    vi: "Điền văn bản tự do",
    en: "Free Text",
  },
};

const CUSTOM_QUESTION_DESC_VI = "Câu hỏi tùy chỉnh cho khách mời";
const CUSTOM_QUESTION_DESC_EN = "Custom question for guests";

function arraysEqual(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
    return false;
  }
  return a.every((item, index) => item === b[index]);
}

export function getLocalizedRsvpQuestionType(type, lang = "vi", typeEn = "") {
  const isEnglish = lang === "en";
  const mapped = QUESTION_TYPE_LABELS[type];
  if (mapped) {
    return isEnglish ? mapped.en : mapped.vi;
  }
  return isEnglish ? typeEn || type : type;
}

export function getLocalizedRsvpQuestionTypes(lang = "vi") {
  const isEnglish = lang === "en";
  return RSVP_QUESTION_TYPES.map((item) => ({
    ...item,
    label: isEnglish ? item.labelEn || item.label : item.label,
  }));
}

export function getLocalizedRsvpQuestion(question, lang = "vi") {
  const isEnglish = lang === "en";
  const preset =
    INITIAL_QUESTIONS_BY_ID[question?.id] ||
    (question?.fieldKey ? INITIAL_QUESTIONS_BY_FIELD_KEY[question.fieldKey] : null);

  const rawTitle = question?.title || "";
  const isDefaultTitle =
    !rawTitle ||
    (preset && (rawTitle === preset.title || rawTitle === preset.titleEn));

  const rawDesc = question?.desc || "";
  const isDefaultDesc =
    !rawDesc ||
    (preset && (rawDesc === preset.desc || rawDesc === preset.descEn));
  const isCustomDefaultDesc =
    rawDesc === CUSTOM_QUESTION_DESC_VI || rawDesc === CUSTOM_QUESTION_DESC_EN;

  const rawFollowUps = Array.isArray(question?.followUps) ? question.followUps : [];
  const isDefaultFollowUps =
    preset &&
    (arraysEqual(rawFollowUps, preset.followUps) ||
      arraysEqual(rawFollowUps, preset.followUpsEn));

  let localizedDesc = isEnglish ? question?.descEn || rawDesc : rawDesc;
  if (isDefaultDesc && preset) {
    localizedDesc = isEnglish ? preset.descEn : preset.desc;
  } else if (isCustomDefaultDesc) {
    localizedDesc = isEnglish ? CUSTOM_QUESTION_DESC_EN : CUSTOM_QUESTION_DESC_VI;
  }

  let localizedFollowUps = isEnglish
    ? question?.followUpsEn || rawFollowUps
    : rawFollowUps;
  if (isDefaultFollowUps && preset) {
    localizedFollowUps = isEnglish ? preset.followUpsEn : preset.followUps;
  }

  return {
    ...question,
    title:
      isDefaultTitle && preset
        ? isEnglish
          ? preset.titleEn
          : preset.title
        : isEnglish
          ? question?.titleEn || rawTitle
          : rawTitle,
    type: getLocalizedRsvpQuestionType(
      question?.type || preset?.type || "",
      lang,
      question?.typeEn || preset?.typeEn || ""
    ),
    desc: localizedDesc,
    followUps: localizedFollowUps,
  };
}

export function getLocalizedRsvpQuestions(lang = "vi", questions = INITIAL_QUESTIONS) {
  const list =
    Array.isArray(questions) && questions.length > 0 ? questions : INITIAL_QUESTIONS;
  return list.map((q) => getLocalizedRsvpQuestion(q, lang));
}

export function getLocalizedRsvpStatusLabel(answer, lang = "vi") {
  const isEnglish = lang === "en";
  const rawStatus = String(answer?.status || "").trim();
  const matched = RSVP_STATUS_OPTIONS.find(
    (opt) =>
      opt.value === rawStatus ||
      opt.label === rawStatus ||
      opt.labelEn === rawStatus ||
      opt.shortLabel === rawStatus ||
      opt.shortLabelEn === rawStatus
  );
  if (matched) {
    return isEnglish ? matched.labelEn : matched.label;
  }
  if (!rawStatus) {
    if (answer?.attending === true) {
      return isEnglish ? "Joyfully Attending" : "Vui vẻ nhận lời tham dự";
    }
    if (answer?.attending === false) {
      return isEnglish ? "Regretfully Declining" : "Rất tiếc không thể tham dự";
    }
    return isEnglish ? "Pending" : "Chờ phản hồi";
  }
  return rawStatus;
}

export function getLocalizedRsvpMealLabel(meal, lang = "vi") {
  const isEnglish = lang === "en";
  const rawMeal = String(meal || "").trim();
  if (!rawMeal) return "—";
  const matched = RSVP_MEAL_OPTIONS.find(
    (opt) =>
      opt.value === rawMeal ||
      opt.label === rawMeal ||
      opt.labelEn === rawMeal
  );
  if (matched) {
    return isEnglish ? matched.labelEn : matched.label;
  }
  return rawMeal;
}

export function getLocalizedRsvpAllergyLabel(allergy, lang = "vi") {
  const isEnglish = lang === "en";
  const raw = String(allergy || "").trim();
  if (!raw || raw === "Không" || raw === "None") {
    return isEnglish ? "None" : "Không";
  }
  return raw;
}

export function resolveLocalizedRsvpThankYou(rawValue, lang = "vi") {
  const isEnglish = lang === "en";
  const targetDefault = isEnglish
    ? RSVP_DEFAULT_SETTINGS.thankYouMessageEn
    : RSVP_DEFAULT_SETTINGS.thankYouMessage;
  if (rawValue === undefined || rawValue === null) {
    return targetDefault;
  }
  const knownDefaults = [
    RSVP_DEFAULT_SETTINGS.thankYouMessage,
    RSVP_DEFAULT_SETTINGS.thankYouMessageEn,
    "Cảm ơn bạn đã phản hồi!",
    "Thank you for your RSVP!",
  ];
  if (knownDefaults.includes(rawValue)) {
    return targetDefault;
  }
  return rawValue;
}
