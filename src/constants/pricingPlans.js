export const PROMO_CONFIG = Object.freeze({
  code: "MUACUOI25",
  discountPercent: 25,
  label: "Ưu đãi mùa cưới",
  description: "Giảm 25% các mẫu thiệp số & website cưới cao cấp",
  extraCodes: {
    MUACUOI25: {
      code: "MUACUOI25",
      discountPercent: 25,
      label: "Ưu đãi mùa cưới (-25%)",
    },
    EVERWEB10: {
      code: "EVERWEB10",
      discountPercent: 10,
      label: "Mã bạn bè (-10%)",
    },
    EVERWED10: {
      code: "EVERWED10",
      discountPercent: 10,
      label: "Ưu đãi EverWedding (-10%)",
    },
  },
});

export const BILLING_CYCLES = Object.freeze({
  EVENT: {
    id: "event",
    label: "Theo 1 Sự kiện",
    sublabel: "Lưu trữ 6 tháng",
    multiplier: 1,
  },
  LIFETIME: {
    id: "lifetime",
    label: "Lưu trữ Vĩnh viễn",
    sublabel: "Trọn đời kỷ niệm",
    multiplier: 1.45,
  },
});

export const PRICING_PLANS = [
  {
    id: "free",
    name: "Cơ Bản",
    tagline: "Khởi tạo nhanh cho tiệc nhỏ & trải nghiệm",
    badge: null,
    popular: false,
    basePrice: 0,
    ctaText: "Bắt đầu miễn phí",
    accentColor: "#6B5E52",
    limits: {
      maxGuests: 50,
      aiDailyQuota: 10,
      customDomain: false,
      removeBranding: false,
      personalizedLinks: false,
    },
    highlights: [
      "1 Website cưới & 1 Thiệp số cơ bản",
      "Quản lý tối đa 50 khách mời & RSVP",
      "1 tài khoản VietQR Hộp mừng cưới",
      "Trợ lý AI EverWedding (10 lượt hỏi/ngày)",
      "Hiển thị chữ ký EverWedding ở chân trang",
    ],
  },
  {
    id: "pro",
    name: "Pro — Mùa Cưới",
    tagline: "Đầy đủ công cụ cho 90% cặp đôi Việt Nam",
    badge: "Phổ biến nhất",
    popular: true,
    basePrice: 499000,
    ctaText: "Chọn gói Pro",
    accentColor: "#3B52DE",
    limits: {
      maxGuests: Infinity,
      aiDailyQuota: 100,
      customDomain: false,
      removeBranding: true,
      personalizedLinks: true,
    },
    highlights: [
      "Mở khóa toàn bộ Website & Thiệp số cao cấp (N00 Biển, Gỗ Cổ Điển...)",
      "Không giới hạn khách mời, RSVP & xuất Excel",
      "Tạo không giới hạn link thiệp cá nhân hóa theo tên khách",
      "Hộp mừng cưới VietQR đủ 2 họ Nhà Trai & Nhà Gái",
      "AI tự động xếp bàn tiệc & lập ngân sách cưới",
      "Ẩn hoàn toàn logo EverWedding trên thiệp của bạn",
    ],
  },
  {
    id: "vip",
    name: "VIP — Trọn Gói",
    tagline: "Đẳng cấp riêng biệt, hỗ trợ 1-1 & tên miền riêng",
    badge: "Cao cấp",
    popular: false,
    basePrice: 999000,
    ctaText: "Chọn gói VIP",
    accentColor: "#C5A059",
    limits: {
      maxGuests: Infinity,
      aiDailyQuota: Infinity,
      customDomain: true,
      removeBranding: true,
      personalizedLinks: true,
    },
    highlights: [
      "Bao gồm toàn bộ tính năng của gói Pro — Mùa Cưới",
      "Tặng Tên miền riêng (.vn / .com) hoặc link rút gọn độc quyền",
      "Gửi thông báo & nhắc lịch RSVP hàng loạt tự động",
      "Thống kê chi tiết từng khách đã mở link nhưng chưa phản hồi",
      "Trợ lý AI không giới hạn lượt & hỗ trợ thiết kế riêng 1-1",
      "Lưu trữ Album ảnh cưới độ phân giải gốc",
    ],
  },
];

export const COMPARISON_GROUPS = [
  {
    category: "Thiết kế Website & Thiệp cưới số",
    rows: [
      {
        label: "Kho mẫu Website & Thiệp số cao cấp (N00, Botanical...)",
        free: "Mẫu cơ bản",
        pro: "Toàn bộ mẫu",
        vip: "Toàn bộ + Thiết kế riêng",
      },
      {
        label: "Link thiệp cá nhân hóa tên từng khách (?guest=...)",
        free: false,
        pro: true,
        vip: true,
      },
      {
        label: "Ẩn logo & chữ ký EverWedding ở chân thiệp",
        free: false,
        pro: true,
        vip: true,
      },
      {
        label: "Tên miền riêng (.vn / .com) & link rút gọn đẹp",
        free: false,
        pro: false,
        vip: true,
      },
    ],
  },
  {
    category: "Khách mời, RSVP & Mừng cưới",
    rows: [
      {
        label: "Số lượng khách mời quản lý & thu thập RSVP",
        free: "Tối đa 50 khách",
        pro: "Không giới hạn",
        vip: "Không giới hạn",
      },
      {
        label: "Thống kê lượt xem link & khách chưa phản hồi RSVP",
        free: "Cơ bản",
        pro: "Chi tiết theo khách",
        vip: "Chi tiết + Nhắc lịch tự động",
      },
      {
        label: "Hộp mừng cưới VietQR thông minh",
        free: "1 tài khoản",
        pro: "2 họ (Trai & Gái)",
        vip: "2 họ + Tùy biến giao diện",
      },
    ],
  },
  {
    category: "Cố vấn Cưới AI & Hậu cần",
    rows: [
      {
        label: "AI lập Checklist & phân bổ Ngân sách",
        free: "10 lượt/ngày",
        pro: "100 lượt/ngày",
        vip: "Không giới hạn",
      },
      {
        label: "AI tự động xếp chỗ vào sơ đồ bàn tiệc",
        free: false,
        pro: true,
        vip: true,
      },
      {
        label: "Hỗ trợ kỹ thuật ưu tiên 1-1 trước ngày cưới",
        free: "Qua cộng đồng",
        pro: "Qua Zalo / Chat",
        vip: "Chuyên viên riêng 24/7",
      },
    ],
  },
];

export const PRICING_FAQS = [
  {
    q: "Tôi có thể tạo thử miễn phí trước khi quyết định nâng cấp không?",
    a: "Hoàn toàn được! Bạn có thể dùng Gói Cơ Bản 0đ để tạo sự kiện, thử thiết kế Website cưới, Thiệp số và chia sẻ cho tối đa 50 khách. Khi cần mở khóa mẫu cao cấp hoặc mời nhiều khách hơn, bạn chỉ cần nâng cấp và toàn bộ dữ liệu cũ vẫn được giữ nguyên.",
  },
  {
    q: "Thanh toán một lần hay phải trả phí hàng tháng?",
    a: "EverWedding thiết kế gói thanh toán 1 lần duy nhất cho toàn bộ mùa cưới của bạn (không tự động gia hạn ẩn). Bạn có thể chọn gói Theo 1 Sự kiện (lưu trữ 6 tháng) hoặc gói Lưu trữ Vĩnh viễn để giữ kỷ niệm trọn đời.",
  },
  {
    q: "Mã giảm giá 25% mùa cưới áp dụng như thế nào?",
    a: "Mã MUACUOI25 được tự động áp dụng ngay khi bạn chọn gói Pro hoặc VIP trong mùa cưới hiện tại, giúp giảm trực tiếp 25% trên tổng giá trị đơn hàng.",
  },
  {
    q: "Khách mời của tôi có cần tải app hay đăng nhập để xem thiệp không?",
    a: "Không cần. Khách mời chỉ cần bấm vào đường link hoặc quét mã QR bằng Camera/Zalo là có thể mở phong bì thiệp, nghe nhạc, xem bản đồ, gửi RSVP và mừng cưới ngay trên trình duyệt.",
  },
];

export const SUBSCRIPTION_STORAGE_KEY = "everweb_active_subscription";

export function getCyclePrice(basePrice, cycleId = "event") {
  if (!basePrice) return 0;
  const cycle =
    Object.values(BILLING_CYCLES).find((c) => c.id === cycleId) ||
    BILLING_CYCLES.EVENT;
  return Math.round((basePrice * cycle.multiplier) / 1000) * 1000;
}

export function calculateDiscountedPrice(price, discountPercent = 0) {
  if (!price) return 0;
  const raw = price * (1 - discountPercent / 100);
  return Math.round(raw / 1000) * 1000;
}

export function formatVnd(amount) {
  if (!amount) return "0đ";
  return `${amount.toLocaleString("vi-VN")}đ`;
}

export function getActiveSubscription() {
  try {
    const raw = localStorage.getItem(SUBSCRIPTION_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveActiveSubscription(subscription) {
  try {
    localStorage.setItem(
      SUBSCRIPTION_STORAGE_KEY,
      JSON.stringify({
        ...subscription,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

const PRICING_DATA_EN = Object.freeze({
  promoConfig: {
    code: PROMO_CONFIG.code,
    discountPercent: PROMO_CONFIG.discountPercent,
    label: "Wedding Season Deal",
    description: "25% off premium digital invitations & wedding websites",
    extraCodes: {
      MUACUOI25: {
        code: "MUACUOI25",
        discountPercent: 25,
        label: "Wedding Season Deal (-25%)",
      },
      EVERWEB10: {
        code: "EVERWEB10",
        discountPercent: 10,
        label: "Friends Referral (-10%)",
      },
      EVERWED10: {
        code: "EVERWED10",
        discountPercent: 10,
        label: "EverWedding Welcome (-10%)",
      },
    },
  },
  billingCycles: {
    EVENT: {
      id: "event",
      label: "Per Event",
      sublabel: "6-month hosting",
      multiplier: 1,
    },
    LIFETIME: {
      id: "lifetime",
      label: "Lifetime Archive",
      sublabel: "Keep memories forever",
      multiplier: 1.45,
    },
  },
  plans: [
    {
      ...PRICING_PLANS[0],
      name: "Basic",
      tagline: "Quick start for intimate weddings & exploration",
      badge: null,
      ctaText: "Start for Free",
      highlights: [
        "1 basic Wedding Website & 1 Digital Invitation",
        "Manage up to 50 guests & RSVP responses",
        "1 VietQR Wedding Gift Box account",
        "EverWedding AI Assistant (10 questions/day)",
        "Includes EverWedding signature in footer",
      ],
    },
    {
      ...PRICING_PLANS[1],
      name: "Pro — Wedding Season",
      tagline: "Complete toolkit chosen by 90% of couples",
      badge: "Most Popular",
      ctaText: "Choose Pro",
      highlights: [
        "Unlock all premium Websites & Digital Invitations (Coastal, Classic Woodgrain...)",
        "Unlimited guests, RSVPs & Excel export",
        "Unlimited personalized invitation links per guest",
        "VietQR Gift Box for both Bride & Groom families",
        "AI auto-seating chart & smart budget planner",
        "Completely remove EverWedding branding on your site",
      ],
    },
    {
      ...PRICING_PLANS[2],
      name: "VIP — All-Inclusive",
      tagline: "Bespoke elegance, 1-on-1 support & custom domain",
      badge: "Premium",
      ctaText: "Choose VIP",
      highlights: [
        "Includes every feature from Pro — Wedding Season",
        "Complimentary custom domain (.vn / .com) or exclusive short URL",
        "Automated bulk RSVP notifications & reminders",
        "Detailed analytics of guests who opened links without replying",
        "Unlimited AI Assistant & 1-on-1 bespoke design support",
        "Original full-resolution wedding photo archive",
      ],
    },
  ],
  comparisonGroups: [
    {
      category: "Wedding Website & Digital Stationery",
      rows: [
        {
          label: "Premium Website & Digital Invitation templates (N00, Botanical...)",
          free: "Basic templates",
          pro: "All templates",
          vip: "All + Custom design",
        },
        {
          label: "Personalized invitation links by guest name (?guest=...)",
          free: false,
          pro: true,
          vip: true,
        },
        {
          label: "Hide EverWedding logo & footer signature",
          free: false,
          pro: true,
          vip: true,
        },
        {
          label: "Custom domain (.vn / .com) & vanity short link",
          free: false,
          pro: false,
          vip: true,
        },
      ],
    },
    {
      category: "Guests, RSVPs & Wedding Gifts",
      rows: [
        {
          label: "Guest management & RSVP capacity",
          free: "Up to 50 guests",
          pro: "Unlimited",
          vip: "Unlimited",
        },
        {
          label: "Link view analytics & non-responder tracking",
          free: "Basic",
          pro: "Per-guest details",
          vip: "Detailed + Auto reminders",
        },
        {
          label: "Smart VietQR Wedding Gift Box",
          free: "1 account",
          pro: "Both families",
          vip: "Both families + Custom UI",
        },
      ],
    },
    {
      category: "AI Wedding Advisor & Logistics",
      rows: [
        {
          label: "AI Checklist & Budget allocation",
          free: "10 prompts/day",
          pro: "100 prompts/day",
          vip: "Unlimited",
        },
        {
          label: "AI automatic seating chart assignment",
          free: false,
          pro: true,
          vip: true,
        },
        {
          label: "Priority 1-on-1 support before the wedding",
          free: "Community",
          pro: "Zalo / Live Chat",
          vip: "Dedicated specialist 24/7",
        },
      ],
    },
  ],
  faqs: [
    {
      q: "Can I try EverWedding for free before upgrading?",
      a: "Absolutely! Start with the free Basic plan to create your event, design your Wedding Website and Digital Invitation, and share with up to 50 guests. Whenever you upgrade, all of your existing data stays intact.",
    },
    {
      q: "Is it a one-time payment or a monthly subscription?",
      a: "EverWedding uses transparent one-time pricing per wedding with zero hidden renewals. Pick either Per Event (6 months hosting) or Lifetime Archive to preserve your memories forever.",
    },
    {
      q: "How does the 25% wedding season discount work?",
      a: "Promo code MUACUOI25 is automatically applied when you choose Pro or VIP during wedding season, deducting 25% directly from your order total.",
    },
    {
      q: "Do my guests need to download an app or log in to view invitations?",
      a: "No app or login required. Guests simply tap your link or scan the QR code from their Camera or Zalo to open the envelope, view directions, send RSVPs, and gift directly in the browser.",
    },
  ],
});

export function getLocalizedPricingData(lang = "vi") {
  if (lang === "en") return PRICING_DATA_EN;
  return {
    promoConfig: PROMO_CONFIG,
    billingCycles: BILLING_CYCLES,
    plans: PRICING_PLANS,
    comparisonGroups: COMPARISON_GROUPS,
    faqs: PRICING_FAQS,
  };
}


