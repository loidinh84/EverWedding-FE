/**
 * Standard Vietnamese Wedding FAQ dataset (mirrors Prisma `wedding_faqs` schema:
 * { wedding_id, question, answer }) for AI Chatbot reference, guest self-service
 * on PublicContactPage, and couple FAQ initialization.
 */

export const WEDDING_FAQ_CATEGORIES = [
  { id: "all", label: "Tất cả", labelEn: "All" },
  { id: "venue", label: "Thời gian & Địa điểm", labelEn: "Time & Venue" },
  { id: "dresscode", label: "Trang phục & Nghi lễ", labelEn: "Dress Code & Rituals" },
  { id: "rsvp", label: "RSVP & Khách mời", labelEn: "RSVP & Guests" },
  { id: "dining", label: "Ẩm thực & Bàn tiệc", labelEn: "Dining & Seating" },
  { id: "gifts_contact", label: "Quà mừng & Liên hệ", labelEn: "Gifts & Contact" },
];

export const WEDDING_FAQ_TEMPLATES = [
  {
    id: "faq-checkin-time",
    category: "venue",
    question: "Khách mời nên có mặt từ mấy giờ để đón tiếp và chụp ảnh?",
    answer:
      "Gia đình bắt đầu đón khách và chụp ảnh lưu niệm tại sảnh trước giờ khai tiệc khoảng 30–45 phút. Bạn có thể xem lịch trình chi tiết từng nghi thức ngay trên Website cưới công khai.",
    questionEn: "What time should guests arrive for check-in and photos?",
    answerEn:
      "We welcome guests and take welcome photos at the foyer 30–45 minutes before the banquet begins. Please check the public wedding website for the exact schedule.",
    aiTags: ["thời gian", "mấy giờ", "đón khách", "khai tiệc", "lịch trình", "time", "schedule"],
  },
  {
    id: "faq-parking-directions",
    category: "venue",
    question: "Nhà hàng / sảnh tiệc có bãi đỗ xe ô tô và xe máy không?",
    answer:
      "Sảnh tiệc có khu vực gửi xe máy và bãi đỗ xe ô tô riêng (có nhân viên bảo vệ hướng dẫn ngay cổng). Nếu bạn đi taxi hoặc xe công nghệ, chỉ cần chọn đúng tên trung tâm tiệc cưới trên bản đồ trong thiệp mời.",
    questionEn: "Is parking available for cars and motorbikes at the venue?",
    answerEn:
      "Yes, dedicated motorbike and car parking is available at the venue with security staff guiding arrivals. For ride-hailing apps, simply search the venue name shown on your invitation map.",
    aiTags: ["gửi xe", "bãi đỗ xe", "chỉ đường", "địa điểm", "parking", "directions", "venue"],
  },
  {
    id: "faq-dress-code",
    category: "dresscode",
    question: "Lễ cưới có quy định trang phục (Dress code) không?",
    answer:
      "Khách mời có thể mặc trang phục lịch sự, thoải mái theo tông màu gợi ý trên thiệp mời (như kem, be, pastel hoặc trang phục dự tiệc trang nhã). Hạn chế mặc màu trắng tinh trùng với váy cô dâu để ảnh kỷ niệm hài hòa hơn.",
    questionEn: "Is there a wedding dress code?",
    answerEn:
      "Smart casual or formal attire in the palette suggested on your invitation (cream, beige, soft pastels, or classic evening wear) is warmly encouraged. Please avoid all-white outfits reserved for the bride.",
    aiTags: ["dress code", "trang phục", "mặc gì", "màu sắc", "attire"],
  },
  {
    id: "faq-ceremony-rituals",
    category: "dresscode",
    question: "Tôi có cần tham dự cả lễ gia tiên buổi sáng và tiệc tối không?",
    answer:
      "Lễ gia tiên buổi sáng thường dành cho hai bên gia đình và bạn bè thân thiết; tiệc cưới chính là nơi đón tiếp toàn thể khách mời. Bạn chỉ cần tham dự đúng khung giờ được ghi trên thiệp mời cá nhân của mình.",
    questionEn: "Do I need to attend both the morning ceremony and evening reception?",
    answerEn:
      "The morning ancestral ceremony is typically intimate for family and close friends, while the main banquet welcomes all guests. Please follow the specific time listed on your personal invitation.",
    aiTags: ["lễ gia tiên", "nghi thức", "buổi sáng", "tiệc tối", "ceremony", "reception"],
  },
  {
    id: "faq-rsvp-deadline",
    category: "rsvp",
    question: "Tôi cần xác nhận tham dự (RSVP) trước ngày nào và bằng cách nào?",
    answer:
      "Bạn vui lòng xác nhận RSVP trước ngày cưới từ 7–10 ngày bằng cách bấm vào đường dẫn RSVP trên thiệp mời hoặc trang cưới công khai. Việc xác nhận sớm giúp cô dâu chú rể sắp xếp bàn tiệc và thực đơn chu đáo nhất.",
    questionEn: "When and how should I submit my RSVP?",
    answerEn:
      "Please confirm your attendance 7–10 days before the wedding via the RSVP link on your invitation or the public wedding website so we can prepare seating and dining thoughtfully.",
    aiTags: ["rsvp", "xác nhận", "tham dự", "hạn chót", "deadline", "confirm"],
  },
  {
    id: "faq-plus-one-children",
    category: "rsvp",
    question: "Tôi có thể đi cùng người thân hoặc mang theo trẻ em không?",
    answer:
      "Gia đình rất hoan nghênh người thân và các bé đến chung vui. Khi điền biểu mẫu RSVP, bạn nhớ chọn đúng tổng số người tham dự (bao gồm người đi cùng và trẻ em nếu cần ghế riêng) để nhà hàng chuẩn bị đủ chỗ ngồi.",
    questionEn: "Can I bring a plus-one or children?",
    answerEn:
      "Loved ones and children are warmly welcome! Please indicate the total number of guests attending (including children needing a seat) in your RSVP form so we can arrange seating comfortably.",
    aiTags: ["trẻ em", "người đi cùng", "plus one", "children", "số người", "ghế"],
  },
  {
    id: "faq-update-rsvp",
    category: "rsvp",
    question: "Nếu lịch trình đột xuất thay đổi sau khi đã xác nhận RSVP thì làm sao?",
    answer:
      "Bạn hoàn toàn có thể mở lại đường dẫn RSVP để cập nhật trạng thái tham dự hoặc nhắn trực tiếp cho cô dâu chú rể trước ngày tiệc ít nhất 2–3 ngày để gia đình điều chỉnh sơ đồ bàn kịp thời.",
    questionEn: "What if my plans change after I already submitted my RSVP?",
    answerEn:
      "You can reopen the RSVP link anytime to update your response, or message the couple directly at least 2–3 days before the wedding so seating arrangements can be updated smoothly.",
    aiTags: ["thay đổi", "hủy", "cập nhật rsvp", "change", "cancel"],
  },
  {
    id: "faq-dietary-vegetarian",
    category: "dining",
    question: "Tôi ăn chay hoặc dị ứng thực phẩm thì nhà hàng có hỗ trợ suất riêng không?",
    answer:
      "Có! Bạn chỉ cần ghi chú rõ yêu cầu ăn chay trường, ăn kiêng hoặc dị ứng hải sản/đậu phộng trong mục ghi chú của biểu mẫu RSVP (hoặc mục lời chúc) để gia đình đặt trước suất ăn riêng với bếp nhà hàng.",
    questionEn: "Are vegetarian meals or allergy accommodations available?",
    answerEn:
      "Yes! Please mention any vegetarian, dietary, or food allergy needs in the notes section of your RSVP form so we can pre-arrange a dedicated meal with the banquet kitchen.",
    aiTags: ["ăn chay", "dị ứng", "thực đơn", "món ăn", "vegetarian", "allergy", "menu"],
  },
  {
    id: "faq-seating-group",
    category: "dining",
    question: "Sơ đồ bàn tiệc được sắp xếp như thế nào, tôi có ngồi cùng nhóm bạn không?",
    answer:
      "Cô dâu chú rể phân bàn theo từng nhóm gia đình, đồng nghiệp và hội bạn thân để mọi người trò chuyện thoải mái nhất. Tại bàn đón tiếp ở sảnh sẽ có bảng tra cứu tên bàn hoặc bạn có thể hỏi lễ tân ngay khi đến.",
    questionEn: "How is seating arranged—will I sit with my friends or group?",
    answerEn:
      "Tables are thoughtfully grouped by family, colleagues, and friend circles so everyone feels right at home. A seating chart at the welcome desk and reception hosts will guide you to your table.",
    aiTags: ["bàn tiệc", "sơ đồ bàn", "chỗ ngồi", "nhóm bạn", "seating", "table"],
  },
  {
    id: "faq-gifts-vietqr",
    category: "gifts_contact",
    question: "Nếu ở xa không thể dự tiệc trực tiếp, tôi có thể gửi lời chúc và quà mừng thế nào?",
    answer:
      "Bạn có thể gửi lời chúc trực tuyến ngay trên trang cưới công khai hoặc quét mã VietQR trên Hộp mừng cưới điện tử (nếu cặp đôi có bật). Mọi tình cảm và lời chúc của bạn đều là món quà quý giá nhất với hai gia đình.",
    questionEn: "If I cannot attend in person, how can I send wishes or a wedding gift?",
    answerEn:
      "You can leave a heartfelt note on the public wedding page or use the digital VietQR gift box if enabled by the couple. Your warm wishes mean the most to us!",
    aiTags: ["quà mừng", "vietqr", "mừng cưới", "ở xa", "lời chúc", "gift", "wish"],
  },
  {
    id: "faq-paper-invitation-address",
    category: "gifts_contact",
    question: "Tôi muốn nhận thiệp mời giấy thì cần cung cấp thông tin gì?",
    answer:
      "Bạn chỉ cần điền Họ tên, Số điện thoại và Địa chỉ nhận thư chi tiết (số nhà, tên đường, phường/xã, quận/huyện, tỉnh/TP) ngay trên trang thu thập thông tin liên hệ này. Dữ liệu chỉ dùng để gửi thiệp và được bảo mật hoàn toàn.",
    questionEn: "What details should I provide to receive a printed invitation?",
    answerEn:
      "Simply fill in your full name, phone number, and complete mailing address on this contact form. Your information is kept strictly private and used only for sending wedding invitations.",
    aiTags: ["thiệp giấy", "địa chỉ", "liên hệ", "bảo mật", "address", "contact", "invitation"],
  },
  {
    id: "faq-hotel-travel",
    category: "gifts_contact",
    question: "Khách mời ở tỉnh xa có gợi ý khách sạn hoặc hỗ trợ di chuyển không?",
    answer:
      "Các gợi ý khách sạn gần sảnh tiệc và thông tin di chuyển được cập nhật trong mục Lưu trú & Di chuyển trên Website cưới công khai. Nếu cần hỗ trợ đặt phòng hoặc đón tiễn, bạn có thể để lại lời nhắn ở ô Lời chúc/Ghi chú.",
    questionEn: "Are there hotel recommendations or travel tips for out-of-town guests?",
    answerEn:
      "Nearby hotel suggestions and travel notes are available in the Travel & Stay section of the public wedding website. Feel free to leave a note in the form if you need help with local arrangements.",
    aiTags: ["khách sạn", "lưu trú", "di chuyển", "ở xa", "hotel", "travel"],
  },
];

export function getWeddingFaqsByLanguage(language = "vi") {
  const isEn = language === "en";
  return WEDDING_FAQ_TEMPLATES.map((item) => ({
    id: item.id,
    category: item.category,
    question: isEn ? item.questionEn : item.question,
    answer: isEn ? item.answerEn : item.answer,
    aiTags: item.aiTags,
  }));
}

export function searchWeddingFaqs({ query = "", category = "all", language = "vi" } = {}) {
  const normalizedQuery = String(query || "").trim().toLowerCase();
  return getWeddingFaqsByLanguage(language).filter((item) => {
    const matchCategory = !category || category === "all" || item.category === category;
    if (!matchCategory) return false;
    if (!normalizedQuery) return true;
    return (
      item.question.toLowerCase().includes(normalizedQuery) ||
      item.answer.toLowerCase().includes(normalizedQuery) ||
      item.aiTags.some((tag) => tag.toLowerCase().includes(normalizedQuery))
    );
  });
}

export function toWeddingFaqDbRecords(weddingId, language = "vi") {
  return getWeddingFaqsByLanguage(language).map((item) => ({
    wedding_id: weddingId,
    question: item.question.slice(0, 255),
    answer: item.answer,
  }));
}

export default WEDDING_FAQ_TEMPLATES;
