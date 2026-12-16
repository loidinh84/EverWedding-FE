export const DEFAULT_SEED_TABLES = [
  { name: "Bàn 1 · Nhà gái", capacity: 8, shape: "round", menu: "Thực đơn Tiệc Chính (Mặn)" },
  { name: "Bàn 2 · Nhà trai", capacity: 8, shape: "round", menu: "Thực đơn Tiệc Chính (Mặn)" },
  { name: "Bàn 3 · Bạn bè", capacity: 8, shape: "round", menu: "Thực đơn Tiệc Chính (Mặn)" },
  { name: "Bàn 4 · Đồng nghiệp", capacity: 8, shape: "round", menu: "Thực đơn Tiệc Chính (Mặn)" },
];

export const DEFAULT_MENU_SETS = [
  {
    id: "set-main",
    name: "Thực đơn Tiệc Chính (Mặn)",
    nameEn: "Main Banquet Menu",
    dishes: [
      { id: "d1", course: "Khai vị", name: "Gỏi ngó sen tôm thịt & Chả giò hải sản" },
      { id: "d2", course: "Khai vị", name: "Súp cua măng tây trứng cút" },
      { id: "d3", course: "Món chính", name: "Gà ta quay mật ong & Xôi gấc" },
      { id: "d4", course: "Món chính", name: "Bò nấu tiêu xanh kèm bánh mì" },
      { id: "d5", course: "Món chính", name: "Lẩu hải sản chua cay & Bún tươi" },
      { id: "d6", course: "Tráng miệng", name: "Chè hạt sen long nhãn thanh mát" },
      { id: "d7", course: "Đồ uống", name: "Bia, Nước ngọt, Nước suối" },
    ],
  },
  {
    id: "set-veg",
    name: "Thực đơn Chay Thanh Đạm",
    nameEn: "Vegetarian Menu",
    dishes: [
      { id: "v1", course: "Khai vị", name: "Gỏi nấm bào ngư & Chả giò chay" },
      { id: "v2", course: "Khai vị", name: "Súp bí đỏ kem tươi hạt bí" },
      { id: "v3", course: "Món chính", name: "Đậu hũ non sốt nấm đông cô" },
      { id: "v4", course: "Món chính", name: "Lẩu nấm thiên nhiên & Mì udon" },
      { id: "v5", course: "Tráng miệng", name: "Rau câu dừa lá dứa" },
      { id: "v6", course: "Đồ uống", name: "Trà hoa cúc & Nước suối" },
    ],
  },
  {
    id: "set-vip",
    name: "Thực đơn VIP Đặc Biệt",
    nameEn: "VIP Special Menu",
    dishes: [
      { id: "p1", course: "Khai vị", name: "Súp bào ngư vi cá hải vị" },
      { id: "p2", course: "Món chính", name: "Tôm hùm nướng phô mai" },
      { id: "p3", course: "Món chính", name: "Thăn bò Úc sốt rượu vang đỏ" },
      { id: "p4", course: "Món chính", name: "Cá mú hấp Hong Kong" },
      { id: "p5", course: "Tráng miệng", name: "Panna Cotta chanh dây & Trái cây" },
      { id: "p6", course: "Đồ uống", name: "Rượu vang đỏ, Bia & Nước ép" },
    ],
  },
];

export const COURSE_OPTIONS = [
  { value: "Khai vị", labelVi: "Khai vị", labelEn: "Appetizer" },
  { value: "Món chính", labelVi: "Món chính", labelEn: "Main Course" },
  { value: "Tráng miệng", labelVi: "Tráng miệng", labelEn: "Dessert" },
  { value: "Đồ uống", labelVi: "Đồ uống", labelEn: "Beverage" },
];

export const TABLE_SHAPE_OPTIONS = [
  { value: "round", labelVi: "Bàn tròn", labelEn: "Round Table" },
  { value: "rectangle", labelVi: "Bàn chữ nhật", labelEn: "Rectangle Table" },
  { value: "square", labelVi: "Bàn vuông", labelEn: "Square Table" },
  { value: "oval", labelVi: "Bàn bầu dục", labelEn: "Oval Table" },
  { value: "long", labelVi: "Bàn dài VIP", labelEn: "Long Banquet" },
];

export const SIDE_FILTER_OPTIONS = [
  { value: "all", labelVi: "Tất cả", labelEn: "All" },
  { value: "groom", labelVi: "Nhà trai", labelEn: "Groom's Side" },
  { value: "bride", labelVi: "Nhà gái", labelEn: "Bride's Side" },
  { value: "both", labelVi: "Bạn bè / Chung", labelEn: "Friends / Both" },
];

export function getCourseLabel(course, isEnglish) {
  const found = COURSE_OPTIONS.find((item) => item.value === course);
  if (!found) return course;
  return isEnglish ? found.labelEn : found.labelVi;
}

export function getInitials(name) {
  if (!name) return "";
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}
