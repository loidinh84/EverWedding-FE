import { CLOUD_ASSETS } from "../constants/cloudAssets";

const heroWedding = CLOUD_ASSETS.HERO_WEDDING;
const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;
const galleryBouquet = CLOUD_ASSETS.GALLERY_BOUQUET;
const galleryDining = CLOUD_ASSETS.GALLERY_DINING;

export const CHAPTER_NAV = [
  { id: "cover", label: "Bìa", href: "#cover" },
  { id: "pillars", label: "Công cụ", href: "#pillars" },
  { id: "schedule", label: "Lịch trình", href: "#schedule" },
  { id: "lookbook", label: "Lookbook", href: "#lookbook" },
  { id: "reviews", label: "Đánh giá", href: "#reviews" },
  { id: "pricing", label: "Gói trải nghiệm", href: "#pricing" },
];

export const COVER_PRESETS = [
  {
    id: "garden",
    label: "Sân vườn · 180 khách",
    guests: 180,
    tables: 18,
    budget: "250 triệu",
    vendors: "10 đối tác",
    aiTip:
      "Lễ hoàng hôn 16:30 giúp ánh sáng tự nhiên đẹp nhất và tiết kiệm đèn sân khấu.",
  },
  {
    id: "intimate",
    label: "Tiệc tối · 120 khách",
    guests: 120,
    tables: 12,
    budget: "165 triệu",
    vendors: "7 đối tác",
    aiTip:
      "Bàn tiệc dài kết hợp nến cao tạo cảm giác gần gũi và tối ưu chi phí hoa tươi.",
  },
  {
    id: "grand",
    label: "Đại tiệc · 300 khách",
    guests: 300,
    tables: 30,
    budget: "420 triệu",
    vendors: "14 đối tác",
    aiTip:
      "Nên khóa số bàn chính thức trước 21 ngày và chia hai cổng đón khách để tránh ùn ứ.",
  },
];

export const MARQUEE_ITEMS = [
  "Quản lý khách mời & sơ đồ bàn",
  "Dự toán ngân sách theo thời gian thực",
  "Tuyển chọn nhà cung cấp uy tín",
  "Trợ lý Chatbot AI đồng hành 24/7",
  "Kiểm soát phản hồi tham dự hai họ minh bạch",
  "Đồng bộ kế hoạch cô dâu & chú rể",
];

export const GUEST_TABLES = [
  {
    id: "Bàn 01",
    group: "Gia đình nhà gái",
    confirmed: 10,
    capacity: 10,
    note: "Khu vực trung tâm · Thực đơn truyền thống",
  },
  {
    id: "Bàn 02",
    group: "Gia đình nhà trai",
    confirmed: 9,
    capacity: 10,
    note: "Khu vực trung tâm · 1 ghế dự phòng người lớn tuổi",
  },
  {
    id: "Bàn 03",
    group: "Bạn thân đại học",
    confirmed: 10,
    capacity: 10,
    note: "Gần sân khấu · Yêu cầu 2 suất ăn chay",
  },
  {
    id: "Bàn 04",
    group: "Đồng nghiệp cô dâu",
    confirmed: 8,
    capacity: 10,
    note: "Cánh trái sảnh · Chờ xác nhận 2 khách",
  },
  {
    id: "Bàn 05",
    group: "Đồng nghiệp chú rể",
    confirmed: 7,
    capacity: 10,
    note: "Cánh phải sảnh · Đã gửi nhắc xác nhận tham dự",
  },
  {
    id: "Bàn 06",
    group: "Khách mời VIP",
    confirmed: 10,
    capacity: 10,
    note: "Hàng đầu · Kèm thiệp đón riêng",
  },
];

export const BUDGET_PRESETS = [150, 250, 400];

export const BUDGET_ALLOCATION = [
  { label: "Địa điểm & Tiệc", pct: 52, color: "#EC4899" },
  { label: "Trang trí & Hoa", pct: 18, color: "#F472B6" },
  { label: "Ảnh, Váy & Makeup", pct: 18, color: "#F9A8D4" },
  { label: "Dự phòng & Nghi lễ", pct: 12, color: "#9D174D" },
];

export const VENDOR_SHOWCASE = [
  {
    id: "atelier-garden",
    name: "Thảo Điền Garden Hall",
    category: "Sảnh tiệc ngoài trời",
    price: "Từ 6,8 triệu / bàn",
    rating: "4.9",
    style: "Sân vườn ánh nắng",
    image: galleryCeremony,
  },
  {
    id: "ivory-florals",
    name: "Ivory Floral Atelier",
    category: "Hoa cưới & Trang trí",
    price: "Từ 18 triệu / gói",
    rating: "5.0",
    style: "Hoa hồng vườn & lụa",
    image: galleryBouquet,
  },
  {
    id: "luxe-banquet",
    name: "Maison Ánh Nến",
    category: "Tiệc tối & Styling bàn",
    price: "Từ 8,5 triệu / bàn",
    rating: "4.8",
    style: "Tiệc tối ấm cúng",
    image: galleryDining,
  },
];

export const AI_SCENARIOS = [
  {
    id: "timeline",
    prompt: "6 tuần cuối cần ưu tiên gì?",
    question:
      "Còn 6 tuần nữa đến ngày cưới, tụi mình cần chốt gấp những đầu việc nào trước?",
    answer:
      "Ưu tiên theo thứ tự: (1) Gửi nhắc xác nhận tham dự để khóa danh sách bàn trong 7 ngày tới, (2) Chốt thực đơn và sơ đồ âm thanh với sảnh tiệc vào tuần thứ 4, (3) Thử váy lần cuối và duyệt kịch bản MC trước ngày cưới 10 ngày.",
  },
  {
    id: "budget",
    prompt: "Tối ưu ngân sách 250 triệu",
    question:
      "Với 250 triệu cho 180 khách, nên phân bổ thế nào để tránh phát sinh?",
    answer:
      "Tỷ lệ an toàn nhất là dành 52% (130tr) cho sảnh tiệc và thực đơn, 18% (45tr) cho hoa tươi trang trí, 18% (45tr) cho ảnh cưới và trang phục, giữ nguyên 12% (30tr) làm quỹ dự phòng cố định.",
  },
  {
    id: "decor",
    prompt: "Gợi ý concept sân vườn",
    question:
      "Nên chọn hoa và ánh sáng thế nào cho lễ cưới ngoài trời buổi chiều?",
    answer:
      "Chọn tông kem ngà phối xanh lá ô-liu để hòa vào nền cỏ tự nhiên. Tổ chức nghi thức lúc 16:30 để đón nắng vàng dịu, sau đó chuyển sang nến trụ cao và dây đèn ấm cho tiệc tối.",
  },
];

export const WEDDING_SCHEDULE = [
  {
    id: "ceremony-family",
    time: "08:30",
    title: "Lễ gia tiên & rước dâu",
    location: "Tư gia hai họ",
    tag: "Nghi lễ sáng",
    description:
      "Hai bên gia đình thực hiện nghi thức dâng hương gia tiên, trao sính lễ và chụp ảnh kỷ niệm cùng người thân.",
  },
  {
    id: "welcome-checkin",
    time: "17:30",
    title: "Đón khách & check-in ảnh cưới",
    location: "Sảnh Hoa Mai · Thảo Điền Garden Hall",
    tag: "Đón khách",
    description:
      "Đón tiếp bạn bè, đồng nghiệp, ghi sổ lưu bút, quét mã QR tìm vị trí bàn tiệc và chụp ảnh tại cổng hoa.",
  },
  {
    id: "vows-ritual",
    time: "18:30",
    title: "Nghi thức lễ thành hôn",
    location: "Sân khấu chính · Sảnh Hoa Mai",
    tag: "Điểm nhấn",
    description:
      "Cô dâu chú rể tiến vào lễ đường, trao nhẫn cưới, rót rượu champagne và cắt bánh cưới dưới sự chứng kiến của hai họ.",
  },
  {
    id: "banquet-dinner",
    time: "19:00",
    title: "Khai tiệc tối & nâng ly chúc mừng",
    location: "Khu vực bàn tiệc trung tâm",
    tag: "Tiệc tối",
    description:
      "Thưởng thức thực đơn 6 món cùng âm nhạc acoustic dịu nhẹ; cô dâu chú rể đi chào và cảm ơn từng bàn tiệc.",
  },
  {
    id: "after-party",
    time: "20:30",
    title: "Tung hoa cưới & giao lưu âm nhạc",
    location: "Sân vườn ánh nến",
    tag: "Giao lưu",
    description:
      "Nghi thức tung hoa cưới, mini-game tương tác cùng khách mời và gửi quà cảm ơn trước khi khép lại buổi tiệc.",
  },
];

export const LOOKBOOK_SLIDES = [
  {
    index: "01",
    title: "Sảnh tiệc ánh vàng",
    meta: "250–300 khách · Đèn chùm & hoa vòm",
    caption:
      "Không gian trần cao kết hợp cổng hoa kem ngà và dãy bàn tiệc dài thanh lịch.",
    image: heroWedding,
  },
  {
    index: "02",
    title: "Lễ cưới sân vườn",
    meta: "150–180 khách · Hoàng hôn 16:30",
    caption:
      "Cổng hoa hồng vườn đặt giữa lối đi sỏi trắng và hàng ghế gỗ tự nhiên.",
    image: galleryCeremony,
  },
  {
    index: "03",
    title: "Bó hoa lụa Ivory",
    meta: "Phụ kiện cô dâu · Tông kem hồng",
    caption:
      "Hoa hồng David Austin phối mẫu đơn hồng phấn cùng dải lụa thô mềm mại.",
    image: galleryBouquet,
  },
  {
    index: "04",
    title: "Tiệc tối ánh nến",
    meta: "80–120 khách · Pha lê & nến cao",
    caption:
      "Bàn tiệc khăn linen tự nhiên điểm nến sáp cao và dao dĩa đồng ánh mờ.",
    image: galleryDining,
  },
];

export const JOURNEY_MILESTONES = [
  {
    step: "01",
    title: "Khởi tạo hồ sơ cưới",
    desc: "Thiết lập ngày dự kiến, quy mô khách mời và tổng ngân sách để hệ thống tự dựng khung chuẩn bị.",
  },
  {
    step: "02",
    title: "Thiết kế website & phân bổ",
    desc: "Tùy biến website cưới công khai, sắp xếp sơ đồ bàn tiệc và kiểm soát từng hạng mục chi phí rõ ràng.",
  },
  {
    step: "03",
    title: "AI đồng hành đến ngày lễ",
    desc: "Theo dõi xác nhận tham dự theo ngày, quản lý lịch trình sự kiện và hỏi đáp trợ lý AI bất kỳ lúc nào.",
  },
];

export const COUPLE_REVIEWS = [
  {
    id: "review-minh-anh-quoc-bao",
    couple: "Quốc Bảo & Minh Anh",
    weddingDate: "Tháng 11/2026",
    location: "TP. Hồ Chí Minh · 220 khách",
    packageName: "Pro — Mùa Cưới",
    rating: 5,
    quote:
      "Tụi mình dựng xong website cưới và gửi link RSVP cho hơn 200 khách chỉ trong một buổi tối. Khách lớn tuổi mở link trên Zalo xem bản đồ, lịch trình và xác nhận tham dự cực kỳ gọn.",
    avatar: CLOUD_ASSETS.WEDDING_COUPLE,
  },
  {
    id: "review-thanh-khang-ngoc-an",
    couple: "Thanh Khang & Ngọc An",
    weddingDate: "Tháng 10/2026",
    location: "Đà Nẵng · 150 khách",
    packageName: "VIP — Trọn Gói",
    rating: 5,
    quote:
      "Tính năng studio chỉnh màu, chọn font tiếng Việt và đổi ảnh bìa trực tiếp giúp tụi mình tự thiết kế trang cưới tông Gỗ Cổ Điển đúng gu mà không cần thuê thiết kế riêng.",
    avatar: CLOUD_ASSETS.SLURPEE_COUPLE,
  },
  {
    id: "review-hoang-nam-khanh-linh",
    couple: "Hoàng Nam & Khánh Linh",
    weddingDate: "Tháng 09/2026",
    location: "Hà Nội · 300 khách",
    packageName: "Pro — Mùa Cưới",
    rating: 5,
    quote:
      "Hai bên gia đình có thể cùng theo dõi danh sách khách xác nhận, món ăn chay và lịch trình rước dâu theo thời gian thực. Giảm hẳn áp lực những tuần sát ngày cưới.",
    avatar: CLOUD_ASSETS.BEACH_THUMB,
  },
];

export const PRICING_TIERS = {
  featured: {
    id: "pro",
    name: "Pro — Mùa Cưới",
    badge: "Phổ biến nhất",
    price: "499.000đ",
    period: "trọn gói 1 tiệc cưới",
    desc: "Mở khóa toàn bộ công cụ thiết kế Website cưới, quản lý khách mời và đồng bộ hai họ trong suốt mùa cưới.",
    features: [
      "Mở khóa toàn bộ bộ màu & mẫu Website cưới cao cấp",
      "Không giới hạn khách mời, RSVP & xuất danh sách bàn tiệc",
      "Tạo link thiệp cá nhân hóa theo tên từng khách mời",
      "Hộp mừng cưới VietQR đủ 2 họ Nhà Trai & Nhà Gái",
      "Trợ lý AI gợi ý lịch trình, ngân sách & sơ đồ bàn",
      "Ẩn hoàn toàn chữ ký EverWedding ở chân trang cưới",
    ],
  },
  companions: [
    {
      id: "free",
      name: "Cơ Bản",
      price: "Miễn phí",
      period: "khởi tạo trải nghiệm",
      desc: "Phù hợp cho cặp đôi mới lên khung ý tưởng, thiết kế thử website cưới và danh sách sơ bộ.",
      features: [
        "1 Website cưới & 1 Thiệp số cơ bản",
        "Quản lý tối đa 50 khách mời & biểu mẫu RSVP",
        "1 tài khoản VietQR Hộp mừng cưới",
        "10 lượt tư vấn Trợ lý AI EverWedding mỗi ngày",
      ],
    },
    {
      id: "vip",
      name: "VIP — Trọn Gói",
      price: "999.000đ",
      period: "trọn gói cao cấp 1-1",
      desc: "Dành cho tiệc cưới quy mô lớn cần tên miền riêng, lưu trữ ảnh gốc và hỗ trợ chuyên sâu 1-1.",
      features: [
        "Toàn bộ quyền lợi gói Pro — Mùa Cưới",
        "Tên miền riêng (.vn / .com) hoặc link rút gọn độc quyền",
        "Nhắc lịch RSVP tự động & thống kê lượt mở thiệp chi tiết",
        "Trợ lý AI không giới hạn lượt & hỗ trợ thiết kế riêng 1-1",
      ],
    },
  ],
};

export const LANDING_DATA_VI = Object.freeze({
  chapterNav: CHAPTER_NAV,
  coverPresets: COVER_PRESETS,
  marqueeItems: MARQUEE_ITEMS,
  guestTables: GUEST_TABLES,
  budgetPresets: BUDGET_PRESETS,
  budgetAllocation: BUDGET_ALLOCATION,
  vendorShowcase: VENDOR_SHOWCASE,
  aiScenarios: AI_SCENARIOS,
  weddingSchedule: WEDDING_SCHEDULE,
  lookbookSlides: LOOKBOOK_SLIDES,
  journeyMilestones: JOURNEY_MILESTONES,
  coupleReviews: COUPLE_REVIEWS,
  pricingTiers: PRICING_TIERS,
});

export const LANDING_DATA_EN = Object.freeze({
  chapterNav: [
    { id: "cover", label: "Cover", href: "#cover" },
    { id: "pillars", label: "Tools", href: "#pillars" },
    { id: "schedule", label: "Schedule", href: "#schedule" },
    { id: "lookbook", label: "Lookbook", href: "#lookbook" },
    { id: "reviews", label: "Reviews", href: "#reviews" },
    { id: "pricing", label: "Plans", href: "#pricing" },
  ],
  coverPresets: [
    {
      id: "garden",
      label: "Garden · 180 guests",
      guests: 180,
      tables: 18,
      budget: "250M VND",
      vendors: "10 vendors",
      aiTip:
        "A 4:30 PM sunset ceremony offers the softest natural light and reduces stage lighting costs.",
    },
    {
      id: "intimate",
      label: "Evening Dinner · 120 guests",
      guests: 120,
      tables: 12,
      budget: "165M VND",
      vendors: "7 vendors",
      aiTip:
        "Long banquet tables paired with taper candles create intimacy while optimizing floral budgets.",
    },
    {
      id: "grand",
      label: "Grand Ballroom · 300 guests",
      guests: 300,
      tables: 30,
      budget: "420M VND",
      vendors: "14 vendors",
      aiTip:
        "Lock your final table count 21 days ahead and open two check-in lanes to prevent entrance queues.",
    },
  ],
  marqueeItems: [
    "Guest list & seating chart management",
    "Real-time wedding budget planner",
    "Curated trusted wedding vendors",
    "24/7 AI wedding assistant chatbot",
    "Transparent RSVPs for both families",
    "Real-time sync for bride & groom",
  ],
  guestTables: [
    {
      id: "Table 01",
      group: "Bride's Family",
      confirmed: 10,
      capacity: 10,
      note: "Center hall · Traditional banquet menu",
    },
    {
      id: "Table 02",
      group: "Groom's Family",
      confirmed: 9,
      capacity: 10,
      note: "Center hall · 1 spare seat for elders",
    },
    {
      id: "Table 03",
      group: "University Friends",
      confirmed: 10,
      capacity: 10,
      note: "Near stage · 2 vegetarian meals requested",
    },
    {
      id: "Table 04",
      group: "Bride's Colleagues",
      confirmed: 8,
      capacity: 10,
      note: "Left wing · 2 RSVPs pending",
    },
    {
      id: "Table 05",
      group: "Groom's Colleagues",
      confirmed: 7,
      capacity: 10,
      note: "Right wing · RSVP reminder sent",
    },
    {
      id: "Table 06",
      group: "VIP Guests",
      confirmed: 10,
      capacity: 10,
      note: "Front row · Personalized welcome cards",
    },
  ],
  budgetPresets: [150, 250, 400],
  budgetAllocation: [
    { label: "Venue & Catering", pct: 52, color: "#EC4899" },
    { label: "Decor & Florals", pct: 18, color: "#F472B6" },
    { label: "Photo, Attire & Makeup", pct: 18, color: "#F9A8D4" },
    { label: "Contingency & Ceremonies", pct: 12, color: "#9D174D" },
  ],
  vendorShowcase: [
    {
      id: "atelier-garden",
      name: "Thao Dien Garden Hall",
      category: "Outdoor Venue",
      price: "From 6.8M VND / table",
      rating: "4.9",
      style: "Sunlit Garden",
      image: galleryCeremony,
    },
    {
      id: "ivory-florals",
      name: "Ivory Floral Atelier",
      category: "Florals & Styling",
      price: "From 18M VND / package",
      rating: "5.0",
      style: "Garden roses & silk",
      image: galleryBouquet,
    },
    {
      id: "luxe-banquet",
      name: "Maison Candlelight",
      category: "Dinner & Table Styling",
      price: "From 8.5M VND / table",
      rating: "4.8",
      style: "Intimate evening banquet",
      image: galleryDining,
    },
  ],
  aiScenarios: [
    {
      id: "timeline",
      prompt: "What to prioritize 6 weeks out?",
      question:
        "We have 6 weeks left until our wedding day. Which tasks should we lock down first?",
      answer:
        "Prioritize in order: (1) Send RSVP reminders to finalize tables within 7 days, (2) Confirm menus and audio layout with your venue by week 4, (3) Complete final dress fitting and MC run-of-show 10 days before the wedding.",
    },
    {
      id: "budget",
      prompt: "Optimize a 250M VND budget",
      question:
        "How should we allocate 250M VND for 180 guests to avoid overspending?",
      answer:
        "A balanced split is 52% (130M) for venue and catering, 18% (45M) for florals and decor, 18% (45M) for photography and attire, keeping 12% (30M) strictly reserved as contingency.",
    },
    {
      id: "decor",
      prompt: "Garden concept styling ideas",
      question:
        "How should we pair flowers and lighting for a late afternoon outdoor ceremony?",
      answer:
        "Pair warm ivory with olive greenery to blend naturally into the lawn. Schedule vows at 4:30 PM for golden hour, then transition to pillar candles and warm string lights for dinner.",
    },
  ],
  weddingSchedule: [
    {
      id: "ceremony-family",
      time: "08:30",
      title: "Ancestral Ceremony & Procession",
      location: "Both Family Homes",
      tag: "Morning Ritual",
      description:
        "Both families perform traditional ancestral rites, exchange wedding gifts, and capture family portraits.",
    },
    {
      id: "welcome-checkin",
      time: "17:30",
      title: "Guest Welcome & Photo Check-in",
      location: "Hoa Mai Hall · Thao Dien Garden Hall",
      tag: "Check-in",
      description:
        "Welcome friends and colleagues, sign the guestbook, scan QR codes for table seating, and take photos at the floral arch.",
    },
    {
      id: "vows-ritual",
      time: "18:30",
      title: "Wedding Ceremony & Vows",
      location: "Main Stage · Hoa Mai Hall",
      tag: "Highlight",
      description:
        "The couple walks down the aisle, exchanges rings, pours the champagne tower, and cuts the wedding cake.",
    },
    {
      id: "banquet-dinner",
      time: "19:00",
      title: "Reception Dinner & Toasts",
      location: "Central Banquet Area",
      tag: "Dinner",
      description:
        "Enjoy a six-course dinner accompanied by live acoustic music as the couple greets and thanks each table.",
    },
    {
      id: "after-party",
      time: "20:30",
      title: "Bouquet Toss & Music After-Party",
      location: "Candlelight Courtyard",
      tag: "Celebration",
      description:
        "Bouquet toss, interactive guest games, and wedding favors before closing out an unforgettable evening.",
    },
  ],
  lookbookSlides: [
    {
      index: "01",
      title: "Golden Ballroom",
      meta: "250–300 guests · Chandeliers & floral arch",
      caption:
        "High ceilings paired with ivory floral arches and elegant long banquet tables.",
      image: heroWedding,
    },
    {
      index: "02",
      title: "Garden Ceremony",
      meta: "150–180 guests · 4:30 PM Sunset",
      caption:
        "A garden rose arch set along a white pebble aisle with natural wooden chairs.",
      image: galleryCeremony,
    },
    {
      index: "03",
      title: "Ivory Silk Bouquet",
      meta: "Bridal accessory · Cream & blush tones",
      caption:
        "David Austin roses paired with blush peonies wrapped in raw silk ribbon.",
      image: galleryBouquet,
    },
    {
      index: "04",
      title: "Candlelight Dinner",
      meta: "80–120 guests · Crystal & taper candles",
      caption:
        "Natural linen tablescapes accented with tall wax candles and brushed brass flatware.",
      image: galleryDining,
    },
  ],
  journeyMilestones: [
    {
      step: "01",
      title: "Create your wedding profile",
      desc: "Set your target date, guest count, and budget so EverWedding generates your planning blueprint automatically.",
    },
    {
      step: "02",
      title: "Design & organize seamlessly",
      desc: "Customize your public wedding website, arrange table seating, and track every budget item transparently.",
    },
    {
      step: "03",
      title: "AI guidance to the big day",
      desc: "Track daily RSVPs, manage your event timeline, and ask the AI wedding assistant anytime.",
    },
  ],
  coupleReviews: [
    {
      id: "review-minh-anh-quoc-bao",
      couple: "Quoc Bao & Minh Anh",
      weddingDate: "Nov 2026",
      location: "Ho Chi Minh City · 220 guests",
      packageName: "Pro — Wedding Season",
      rating: 5,
      quote:
        "We built our wedding website and shared RSVP links with over 200 guests in a single evening. Even older relatives opened it smoothly on Zalo to check directions and confirm attendance.",
      avatar: CLOUD_ASSETS.WEDDING_COUPLE,
    },
    {
      id: "review-thanh-khang-ngoc-an",
      couple: "Thanh Khang & Ngoc An",
      weddingDate: "Oct 2026",
      location: "Da Nang · 150 guests",
      packageName: "VIP — All-Inclusive",
      rating: 5,
      quote:
        "The live Website Studio let us tweak colors, Vietnamese typography, and cover photos until our Classic Woodgrain wedding site matched our exact aesthetic without hiring an agency.",
      avatar: CLOUD_ASSETS.SLURPEE_COUPLE,
    },
    {
      id: "review-hoang-nam-khanh-linh",
      couple: "Hoang Nam & Khanh Linh",
      weddingDate: "Sep 2026",
      location: "Hanoi · 300 guests",
      packageName: "Pro — Wedding Season",
      rating: 5,
      quote:
        "Both families tracked confirmed guests, vegetarian meals, and our morning ceremony timeline in real time. It took so much stress off the final weeks.",
      avatar: CLOUD_ASSETS.BEACH_THUMB,
    },
  ],
  pricingTiers: {
    featured: {
      id: "pro",
      name: "Pro — Wedding Season",
      badge: "Most Popular",
      price: "499,000 VND",
      period: "one-time per wedding",
      desc: "Unlock the full Wedding Website Studio, unlimited guests, and real-time sync for both families.",
      features: [
        "Unlock all premium Website & Studio themes",
        "Unlimited guests, RSVPs & seating exports",
        "Personalized invitation links for every guest",
        "VietQR gift boxes for both Bride & Groom families",
        "AI timeline, budget & smart seating assistant",
        "Remove EverWedding branding from your site footer",
      ],
    },
    companions: [
      {
        id: "free",
        name: "Basic",
        price: "Free",
        period: "start exploring",
        desc: "Ideal for couples sketching initial ideas, previewing their wedding website, and drafting guest lists.",
        features: [
          "1 basic Wedding Website & Digital Invitation",
          "Up to 50 guests & RSVP collection",
          "1 VietQR Wedding Gift account",
          "10 EverWedding AI assistant questions/day",
        ],
      },
      {
        id: "vip",
        name: "VIP — All-Inclusive",
        price: "999,000 VND",
        period: "premium 1-on-1 package",
        desc: "Tailored for grand celebrations needing a custom domain, full-res gallery, and 1-on-1 support.",
        features: [
          "Everything included in Pro — Wedding Season",
          "Custom domain (.vn / .com) or exclusive short link",
          "Automated RSVP reminders & open-rate analytics",
          "Unlimited AI assistant & dedicated 1-on-1 design support",
        ],
      },
    ],
  },
});

export const LANDING_DATA_BY_LANG = Object.freeze({
  vi: LANDING_DATA_VI,
  en: LANDING_DATA_EN,
});

export function getLandingData(lang = "vi") {
  return lang === "en" ? LANDING_DATA_EN : LANDING_DATA_VI;
}

