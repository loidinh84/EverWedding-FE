import { CLOUD_ASSETS } from "./cloudAssets";

const galleryBouquet = CLOUD_ASSETS.GALLERY_BOUQUET;
const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;
const galleryDining = CLOUD_ASSETS.GALLERY_DINING;
const heroWedding = CLOUD_ASSETS.HERO_WEDDING;

export const COLOR_THEMES = [
  {
    id: "woodgrain",
    name: "Gỗ Cổ Điển",
    nameEn: "Classic Woodgrain",
    description:
      "Tông gỗ trầm kết hợp nền kem ấm, phù hợp tiệc cưới truyền thống và sang trọng.",
    descriptionEn:
      "Warm espresso wood tones paired with ivory parchment for timeless traditional celebrations.",
    outerBg: "#4A3423",
    outerPattern:
      "repeating-linear-gradient(180deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px), linear-gradient(135deg, #563C28 0%, #3E2A1B 50%, #4E3725 100%)",
    bg: "#EDE8E1",
    accent: "#5D4532",
    text: "#2C2117",
  },
  {
    id: "cobalt",
    name: "Xanh Hiện Đại",
    nameEn: "Modern Cobalt",
    description:
      "Nền sáng tinh gọn phối điểm nhấn xanh cobalt trẻ trung, dễ đọc trên di động.",
    descriptionEn:
      "Crisp light canvas accented with vibrant cobalt blue for clean modern readability.",
    outerBg: "#E6EBF7",
    outerPattern: "linear-gradient(135deg, #E8EDFA 0%, #DCE3F5 100%)",
    bg: "#FAF8F5",
    accent: "#3B52DE",
    text: "#2C2117",
  },
  {
    id: "champagne",
    name: "Vàng Champagne",
    nameEn: "Champagne Gold",
    description:
      "Ánh vàng rượu champagne dịu mắt cho không gian sảnh tiệc khách sạn cao cấp.",
    descriptionEn:
      "Soft champagne gold hues suited for elegant hotel ballrooms and evening receptions.",
    outerBg: "#EFE6D8",
    outerPattern: "linear-gradient(135deg, #F2EAE0 0%, #E7DBC9 100%)",
    bg: "#FAF6F0",
    accent: "#B88E44",
    text: "#3B2A1A",
  },
  {
    id: "sage",
    name: "Xanh Olive",
    nameEn: "Olive Sage",
    description:
      "Sắc xanh lá ô-liu nhẹ nhàng hài hòa cùng tiệc cưới sân vườn ngoài trời.",
    descriptionEn:
      "Muted botanical sage green designed to harmonize with sunlit outdoor garden weddings.",
    outerBg: "#DDE4DA",
    outerPattern: "linear-gradient(135deg, #E2E8DF 0%, #CFD9CB 100%)",
    bg: "#F4F6F2",
    accent: "#5F7161",
    text: "#243025",
  },
  {
    id: "rose",
    name: "Hồng Phấn",
    nameEn: "Blush Rose",
    description:
      "Tông hồng pastel lãng mạn, mềm mại cho concept hoa tươi và tiệc tối ấm cúng.",
    descriptionEn:
      "Romantic blush pastel tones crafted for floral themes and intimate candlelit dinners.",
    outerBg: "#F5E2E5",
    outerPattern: "linear-gradient(135deg, #F8E8EB 0%, #EED5DA 100%)",
    bg: "#FDF6F6",
    accent: "#B85D6E",
    text: "#3B2127",
  },
];

export const FONT_OPTIONS = [
  {
    id: "cormorant",
    label: "Cormorant Garamond",
    style: '"Cormorant Garamond", Georgia, serif',
    tag: "Cổ điển",
    tagEn: "Classic",
  },
  {
    id: "playfair",
    label: "Playfair Display",
    style: '"Playfair Display", Georgia, serif',
    tag: "Sang trọng",
    tagEn: "Editorial",
  },
  {
    id: "lora",
    label: "Lora",
    style: '"Lora", Georgia, serif',
    tag: "Thanh lịch",
    tagEn: "Refined",
  },
  {
    id: "merriweather",
    label: "Merriweather",
    style: '"Merriweather", Georgia, serif',
    tag: "Trang trọng",
    tagEn: "Formal",
  },
  {
    id: "vietnam",
    label: "Be Vietnam Pro",
    style: '"Be Vietnam Pro", sans-serif',
    tag: "Hiện đại",
    tagEn: "Modern",
  },
  {
    id: "montserrat",
    label: "Montserrat",
    style: '"Montserrat", sans-serif',
    tag: "Tối giản",
    tagEn: "Minimal",
  },
  {
    id: "dancing",
    label: "Dancing Script",
    style: '"Dancing Script", cursive',
    tag: "Chữ ký",
    tagEn: "Script",
  },
];

export const COVER_IMAGES = [
  { id: "hero", label: "Sảnh tiệc hoa", labelEn: "Floral Ballroom", src: heroWedding },
  {
    id: "ceremony",
    label: "Cổng hoa ngoài trời",
    labelEn: "Outdoor Floral Arch",
    src: galleryCeremony,
  },
  {
    id: "bouquet",
    label: "Hoa cưới cầm tay",
    labelEn: "Bridal Bouquet",
    src: galleryBouquet,
  },
  { id: "dining", label: "Bàn tiệc tối", labelEn: "Evening Banquet", src: galleryDining },
  {
    id: "cloud-arch",
    label: "Cổng hoa kính (Cloud)",
    labelEn: "Glass Arch (Cloud)",
    src: CLOUD_ASSETS.RSVP_ARCH_029,
  },
];

export const ART_STYLES = [
  { id: "lace", label: "Hoa ren góc cổ điển", labelEn: "Classic Corner Lace" },
  { id: "botanical", label: "Lá Botanical mềm mại", labelEn: "Soft Botanical Leaves" },
  { id: "deco", label: "Khung Art Deco", labelEn: "Art Deco Frame" },
  { id: "minimal", label: "Viền tối giản", labelEn: "Minimal Border" },
  { id: "none", label: "Không hoạ tiết", labelEn: "No Artwork" },
];

export const ART_COLORS = ["#FFFFFF", "#E5C687", "#3B52DE", "#5D4532"];

export const INITIAL_PAGES = [
  { key: "welcome", label: "Chào mừng", labelEn: "Welcome", visible: true },
  { key: "story", label: "Chuyện tình yêu", labelEn: "Our Story", visible: true },
  { key: "schedule", label: "Lịch trình", labelEn: "Schedule", visible: true },
  { key: "stay", label: "Nơi lưu trú", labelEn: "Travel & Stay", visible: true },
  { key: "party", label: "Phù dâu & Phù rể", labelEn: "Wedding Party", visible: true },
  { key: "qa", label: "Hỏi đáp (Q&A)", labelEn: "Q&A", visible: true },
  { key: "registry", label: "Quà mừng", labelEn: "Registry", visible: true },
  { key: "gallery", label: "Album ảnh", labelEn: "Photo Gallery", visible: true },
];

export const CHECKLIST = [
  "Chọn mẫu giao diện & bảng màu",
  "Chọn ảnh bìa & hoạ tiết góc",
  "Kiểm tra lịch trình ngày cưới",
  "Cập nhật địa điểm & lưu trú",
  "Xuất bản Website cưới",
];

export const CHECKLIST_EN = [
  "Choose layout & color theme",
  "Pick cover photo & corner artwork",
  "Review wedding day schedule",
  "Update venue & accommodation",
  "Publish your Wedding Website",
];

export const DEFAULT_WEBSITE_CONFIG = {
  themeId: "woodgrain",
  colorMode: "light",
  customColors: null,
  layoutMode: "scroll",
  titlePosition: "below",
  overlayOpacity: 20,
  fontId: "cormorant",
  fontScale: "md",
  letterSpacing: "normal",
  coverId: "ceremony",
  customCoverUrl: "",
  artId: "lace",
  artColor: "#FFFFFF",
  artOpacity: 80,
  storyText:
    "Từ những buổi chiều cà phê tình cờ đến lời hẹn ước trăm năm, tụi mình rất hạnh phúc được chia sẻ khoảnh khắc đặc biệt này cùng gia đình và những người bạn thân thương nhất.",
  storyTextEn:
    "From serendipitous afternoon coffees to a lifetime promise, we are overjoyed to celebrate this unforgettable milestone with our family and dearest friends.",
  pages: INITIAL_PAGES,
  doneSteps: [0, 1],
};

export function getColorThemeById(themeId) {
  return COLOR_THEMES.find((theme) => theme.id === themeId) || COLOR_THEMES[0];
}

export function getFontOptionById(fontId) {
  return FONT_OPTIONS.find((font) => font.id === fontId) || FONT_OPTIONS[0];
}

export function getCoverImageById(coverId) {
  return COVER_IMAGES.find((cover) => cover.id === coverId) || COVER_IMAGES[1];
}

export function getLocalizedWebsiteThemes(lang = "vi") {
  const isEn = lang === "en";
  return {
    colorThemes: COLOR_THEMES.map((theme) => ({
      ...theme,
      name: isEn ? theme.nameEn : theme.name,
      description: isEn ? theme.descriptionEn : theme.description,
    })),
    fontOptions: FONT_OPTIONS.map((font) => ({
      ...font,
      tag: isEn ? font.tagEn : font.tag,
    })),
    coverImages: COVER_IMAGES.map((cover) => ({
      ...cover,
      label: isEn ? cover.labelEn : cover.label,
    })),
    artStyles: ART_STYLES.map((art) => ({
      ...art,
      label: isEn ? art.labelEn : art.label,
    })),
    pages: INITIAL_PAGES.map((page) => ({
      ...page,
      label: isEn ? page.labelEn : page.label,
    })),
    checklist: isEn ? CHECKLIST_EN : CHECKLIST,
    defaultStoryText: isEn
      ? DEFAULT_WEBSITE_CONFIG.storyTextEn
      : DEFAULT_WEBSITE_CONFIG.storyText,
  };
}
