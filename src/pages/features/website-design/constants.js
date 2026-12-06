import {
  Eye,
  Image as ImageIcon,
  Layout,
  Palette,
  Sparkles,
  Type,
} from "lucide-react";

export {
  ART_COLORS,
  ART_STYLES,
  CHECKLIST,
  CHECKLIST_EN,
  COLOR_THEMES,
  COVER_IMAGES,
  DEFAULT_WEBSITE_CONFIG,
  FONT_OPTIONS,
  INITIAL_PAGES,
  getColorThemeById,
  getCoverImageById,
  getFontOptionById,
  getLocalizedWebsiteThemes,
} from "../../../constants/websiteThemes";

export const CSS_SNIPPETS = [
  {
    label: "Bo tròn ảnh Album",
    code: "#everweb-site-preview img { border-radius: 20px; }",
  },
  {
    label: "Nút RSVP đổ bóng nổi",
    code: "#everweb-site-preview .rsvp-cta-btn { box-shadow: 0 10px 25px rgba(59,82,222,0.35); transform: scale(1.04); }",
  },
  {
    label: "Tiêu đề giãn cách rộng",
    code: "#everweb-site-preview h3, #everweb-site-preview h4 { letter-spacing: 0.08em; }",
  },
];

export const DESIGN_TABS = [
  { key: "layout", label: "Bố cục & Ảnh bìa", icon: Layout },
  { key: "color", label: "Màu sắc", icon: Palette },
  { key: "font", label: "Phông chữ", icon: Type },
  { key: "art", label: "Hoạ tiết", icon: Sparkles },
  { key: "linkPreview", label: "Ảnh chia sẻ Link", icon: ImageIcon },
  { key: "pages", label: "Các trang hiển thị", icon: Eye },
  { key: "css", label: "Tuỳ chỉnh CSS", icon: Layout },
];
