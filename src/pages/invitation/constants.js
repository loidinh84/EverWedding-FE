import { CLOUD_ASSETS } from "../../constants/cloudAssets";

const beachHero = CLOUD_ASSETS.BEACH_HERO;
const beachThumb = CLOUD_ASSETS.BEACH_THUMB;
const weddingCouple = CLOUD_ASSETS.WEDDING_COUPLE;
const slurpeeCouple = CLOUD_ASSETS.SLURPEE_COUPLE;

export const INITIAL_INVITATION_DATA = {
  title: "LỄ THÀNH HÔN",
  groom_name: "Sơn Tùng",
  bride_name: "Như Ý",
  quote:
    "Ở thời điểm phù hợp nhất, mặc lên người bộ váy cưới đẹp nhất, gả cho người đáng tin cậy nhất.",
  groom_parents: "Ô. Nguyễn Văn Sơn & B. Lê Thị Tám",
  bride_parents: "Ô. Trần Thái & B. Vũ Thị Thạch",
  groom_address: "SN 73, Đường Đồng Quế, Phường Thạch Quý, TP. Hà Tĩnh",
  bride_address: "Đường Nguyễn Công Trứ, Phường Nam Hà, TP. Hà Tĩnh",
  wedding_date: "2026-11-13T11:00:00.000Z",
  wedding_date_display: "11:00 · THỨ SÁU, 13.11.2026",
  date_badge: "13.11.2026",
  lunar_date: "05 tháng 10 năm Bính Ngọ",
  venue_name: "Tư gia Nhà Trai",
  hall_name: "Sảnh Hoa Mai",
  venue_address: "Số 2, Đại Lộ Xô Viết Nghệ Tĩnh, TP. Hà Tĩnh",
  map_url: "https://maps.google.com/?q=So+2+Dai+Lo+Xo+Viet+Nghe+Tinh+Ha+Tinh",
  hero_photo: beachHero,
  groom_photo: slurpeeCouple,
  bride_photo: beachThumb,
  groom_bank: {
    bank_name: "Vietcombank",
    bank_id: "VCB",
    account_no: "",
    account_name: "",
  },
  bride_bank: {
    bank_name: "MB Bank",
    bank_id: "MB",
    account_no: "",
    account_name: "",
  },
  events: [
    {
      title: "LỄ THÀNH HÔN",
      time: "11:00 Thứ Sáu, 13.11.2026",
      venue: "Tư gia Nhà Trai - Sảnh Hoa Mai",
      address: "Số 2, Đại Lộ Xô Viết Nghệ Tĩnh, TP. Hà Tĩnh",
      photo: beachHero,
    },
    {
      title: "TIỆC CƯỚI NHÀ TRAI",
      time: "11:30 Thứ Sáu, 13.11.2026",
      venue: "Tư gia Nhà Trai",
      address: "SN 73, Đường Đồng Quế, TP. Hà Tĩnh",
      photo: beachThumb,
    },
    {
      title: "TIỆC CƯỚI NHÀ GÁI",
      time: "09:00 Thứ Năm, 12.11.2026",
      venue: "Tư gia Nhà Gái",
      address: "Đường Nguyễn Công Trứ, TP. Hà Tĩnh",
      photo: weddingCouple,
    },
  ],
  timeline: [
    { time: "10:30", label: "Đón khách", desc: "Đón tiếp quý khách & Chụp ảnh lưu niệm" },
    { time: "11:00", label: "Lễ thành hôn", desc: "Nghi thức hôn lễ trang trọng trước hai họ" },
    { time: "11:30", label: "Khai tiệc", desc: "Nâng ly chúc mừng và thưởng thức tiệc cưới" },
    { time: "12:30", label: "Chụp ảnh", desc: "Giao lưu âm nhạc và chụp ảnh kỷ niệm" },
  ],
};

export const INITIAL_INVITATION_DATA_EN = {
  ...INITIAL_INVITATION_DATA,
  title: "WEDDING CEREMONY",
  quote:
    "At the right moment, in the loveliest wedding gown, marrying the one I trust most.",
  groom_parents: "Mr. Nguyễn Văn Sơn & Mrs. Lê Thị Tám",
  bride_parents: "Mr. Trần Thái & Mrs. Vũ Thị Thạch",
  groom_address: "No. 73, Dong Que St., Thach Quy Ward, Ha Tinh City",
  bride_address: "Nguyen Cong Tru St., Nam Ha Ward, Ha Tinh City",
  wedding_date_display: "11:00 · FRIDAY, 13.11.2026",
  lunar_date: "5th day of the 10th Lunar Month, Year of the Fire Horse",
  venue_name: "Groom's Family Residence",
  hall_name: "Hoa Mai Hall",
  venue_address: "No. 2, Xo Viet Nghe Tinh Blvd., Ha Tinh City",
  events: [
    {
      title: "WEDDING CEREMONY",
      time: "11:00 Friday, 13.11.2026",
      venue: "Groom's Family Residence - Hoa Mai Hall",
      address: "No. 2, Xo Viet Nghe Tinh Blvd., Ha Tinh City",
      photo: beachHero,
    },
    {
      title: "GROOM'S FAMILY RECEPTION",
      time: "11:30 Friday, 13.11.2026",
      venue: "Groom's Family Residence",
      address: "No. 73, Dong Que St., Ha Tinh City",
      photo: beachThumb,
    },
    {
      title: "BRIDE'S FAMILY RECEPTION",
      time: "09:00 Thursday, 12.11.2026",
      venue: "Bride's Family Residence",
      address: "Nguyen Cong Tru St., Ha Tinh City",
      photo: weddingCouple,
    },
  ],
  timeline: [
    { time: "10:30", label: "Guest Welcome", desc: "Welcoming guests & keepsake portraits" },
    { time: "11:00", label: "Wedding Ceremony", desc: "Formal wedding vows before both families" },
    { time: "11:30", label: "Banquet Begins", desc: "Celebratory toast and wedding feast" },
    { time: "12:30", label: "Photos & Music", desc: "Live music, mingling, and group photos" },
  ],
};

export function getInitialInvitationData(lang = "vi") {
  return lang === "en" ? INITIAL_INVITATION_DATA_EN : INITIAL_INVITATION_DATA;
}

export const INITIAL_WISHES = [];

export const INITIAL_GUEST_TRACKING = [];
