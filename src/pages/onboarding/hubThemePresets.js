import { CLOUD_ASSETS } from "../../constants/cloudAssets";

const galleryBouquet = CLOUD_ASSETS.GALLERY_BOUQUET;
const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;
const galleryDining = CLOUD_ASSETS.GALLERY_DINING;
const heroWedding = CLOUD_ASSETS.HERO_WEDDING;

export const COLOR_THEMES = [
  {
    id: "woodgrain",
    name: "Gỗ Cổ Điển",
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
    outerBg: "#E6EBF7",
    outerPattern: "linear-gradient(135deg, #E8EDFA 0%, #DCE3F5 100%)",
    bg: "#FAF8F5",
    accent: "#3B52DE",
    text: "#2C2117",
  },
  {
    id: "champagne",
    name: "Vàng Champagne",
    outerBg: "#EFE6D8",
    outerPattern: "linear-gradient(135deg, #F2EAE0 0%, #E7DBC9 100%)",
    bg: "#FAF6F0",
    accent: "#B88E44",
    text: "#3B2A1A",
  },
  {
    id: "sage",
    name: "Xanh Olive",
    outerBg: "#DDE4DA",
    outerPattern: "linear-gradient(135deg, #E2E8DF 0%, #CFD9CB 100%)",
    bg: "#F4F6F2",
    accent: "#5F7161",
    text: "#243025",
  },
  {
    id: "rose",
    name: "Hồng Phấn",
    outerBg: "#F5E2E5",
    outerPattern: "linear-gradient(135deg, #F8E8EB 0%, #EED5DA 100%)",
    bg: "#FDF6F6",
    accent: "#B85D6E",
    text: "#3B2127",
  },
];

export const FONT_OPTIONS = [
  { id: "cormorant", label: "Cormorant Garamond", style: '"Cormorant Garamond", Georgia, serif', tag: "Cổ điển" },
  { id: "playfair", label: "Playfair Display", style: '"Playfair Display", Georgia, serif', tag: "Sang trọng" },
  { id: "lora", label: "Lora", style: '"Lora", Georgia, serif', tag: "Thanh lịch" },
  { id: "merriweather", label: "Merriweather", style: '"Merriweather", Georgia, serif', tag: "Trang trọng" },
  { id: "vietnam", label: "Be Vietnam Pro", style: '"Be Vietnam Pro", sans-serif', tag: "Hiện đại" },
  { id: "montserrat", label: "Montserrat", style: '"Montserrat", sans-serif', tag: "Tối giản" },
  { id: "dancing", label: "Dancing Script", style: '"Dancing Script", cursive', tag: "Chữ ký" },
];

export const COVER_IMAGES = [
  { id: "hero", label: "Sảnh tiệc hoa", src: heroWedding },
  { id: "ceremony", label: "Cổng hoa ngoài trời", src: galleryCeremony },
  { id: "bouquet", label: "Hoa cưới cầm tay", src: galleryBouquet },
  { id: "dining", label: "Bàn tiệc tối", src: galleryDining },
  {
    id: "cloud-arch",
    label: "Cổng hoa kính (Cloud)",
    src: CLOUD_ASSETS.RSVP_ARCH_029,
  },
];
