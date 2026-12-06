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
