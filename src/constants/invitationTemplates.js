import { CLOUD_ASSETS, CLOUD_GALLERY } from "./cloudAssets.js";

const beachHero = CLOUD_ASSETS.BEACH_HERO;
const beachThumb = CLOUD_ASSETS.BEACH_THUMB;
const slurpeeCouple = CLOUD_ASSETS.SLURPEE_COUPLE;
const heroWedding = CLOUD_ASSETS.HERO_WEDDING;
const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;
const galleryBouquet = CLOUD_ASSETS.GALLERY_BOUQUET;
const galleryDining = CLOUD_ASSETS.GALLERY_DINING;
const weddingCouple = CLOUD_ASSETS.WEDDING_COUPLE;

/**
 * Chuẩn 04 danh xưng nghi thức cưới hỏi Việt Nam (theo EW-60 / EW-65).
 */
export const CEREMONY_TYPE_OPTIONS = [
  {
    id: "le-thanh-hon",
    label: "LỄ THÀNH HÔN",
    labelEn: "WEDDING CEREMONY",
    hostSide: "groom",
    description:
      "Nghi thức cưới chính thức tại Nhà Trai hoặc trung tâm tiệc cưới chung của hai gia đình.",
    descriptionEn:
      "Official wedding ceremony hosted by the groom's family or jointly by both families.",
  },
  {
    id: "le-vu-quy",
    label: "LỄ VU QUY",
    labelEn: "BRIDE'S FAMILY CEREMONY",
    hostSide: "bride",
    description:
      "Lễ rước dâu và tiệc mừng tổ chức tại tư gia hoặc nhà hàng phía Nhà Gái.",
    descriptionEn:
      "Traditional bridal send-off and reception hosted by the bride's family.",
  },
  {
    id: "le-tan-hon",
    label: "LỄ TÂN HÔN",
    labelEn: "GROOM'S RECEPTION",
    hostSide: "groom",
    description:
      "Tiệc đón dâu mới về gia đình Nhà Trai sau khi hoàn tất nghi thức rước dâu.",
    descriptionEn:
      "Welcome reception hosted by the groom's family after the bridal procession.",
  },
  {
    id: "tiec-bao-hy",
    label: "TIỆC BÁO HỶ",
    labelEn: "WEDDING CELEBRATION",
    hostSide: "both",
    description:
      "Tiệc thân mật báo tin vui tới bạn bè, đồng nghiệp ở xa sau lễ gia tiên.",
    descriptionEn:
      "Intimate celebration dinner for friends and colleagues following the family rites.",
  },
];

/**
 * Danh xưng chuẩn tiếng Việt dùng cá nhân hóa bao thư, thiệp điện tử & email.
 */
export const GUEST_SALUTATIONS = [
  "Ông",
  "Bà",
  "Ông/Bà",
  "Bác",
  "Chú",
  "Cô",
  "Cậu",
  "Mợ",
  "Anh",
  "Chị",
  "Anh/Chị",
  "Em",
  "Bạn",
  "Gia đình",
];

/**
 * Hằng số cấu hình bố cục & nội dung chuẩn 05 mẫu thiệp điện tử N00–N04.
 * Giữ nguyên toàn bộ khóa màu sắc/ảnh cũ để tương thích 100% với InvitationPreview & EnvelopeIntro.
 */
export const INVITATION_TEMPLATES = [
  {
    id: "n00-beach",
    layoutType: "beach",
    code: "N00",
    name: "Ngoại Cảnh Biển",
    nameEn: "Coastal Romance",
    tag: "Mặc định · Phong bì sáp",
    tagEn: "Default · Wax-Seal Envelope",
    description:
      "Phong bì kem hoa xanh tím pastel, cổng vòm xám ghi và bố cục ảnh ngoại cảnh biển.",
    descriptionEn:
      "Cream floral envelope in periwinkle tones with a stone arch hero and coastal photo layout.",
    pageBg: "#FBFBF9",
    envelopeBg: "#FAF9F5",
    envelopeCardBg: "#FAF8F5",
    envelopeFlapBg: "#F3EFE6",
    envelopeBorder: "#E8E2D5",
    flowerPrimary: "#889BE8",
    flowerSecondary: "#A4B3F5",
    flowerLeaf: "#68846D",
    sealFrom: "#E5B94C",
    sealVia: "#D4A034",
    sealTo: "#9A701C",
    accent: "#8C6D3F",
    accentDark: "#5E4726",
    accentSoft: "#FAF9F5",
    bannerBg: "#595E63",
    headingFont: "font-['Dancing_Script']",
    defaultPhotos: {
      hero_photo: beachHero,
      groom_photo: slurpeeCouple,
      bride_photo: beachThumb,
    },
    ceremonyTypes: ["LỄ THÀNH HÔN", "TIỆC BÁO HỶ"],
    layoutConfig: {
      envelopeStyle: "wax-seal-single",
      heroVariant: "arched-coastal",
      twoFamilyAlignment: "symmetric-columns",
      fontPair: "Dancing Script + Be Vietnam Pro",
      hasCountdown: true,
      hasBankRevealToggle: false,
      supportsCustomMusic: true,
      dressCodePalette: ["#F5EFE6", "#9DB2CE", "#D8CFC4", "#68846D"],
      sectionsOrder: [
        "envelope-intro",
        "hero-banner",
        "couple-story",
        "two-families",
        "event-schedule",
        "timeline",
        "gallery",
        "rsvp",
        "gift-box",
      ],
    },
    defaultCopy: {
      ceremonyTitle: "LỄ THÀNH HÔN",
      ceremonyTitleEn: "WEDDING CEREMONY",
      envelopeGreeting: "TRÂN TRỌNG KÍNH MỜI",
      envelopeGreetingEn: "CORDIALLY INVITING",
      quote:
        "Giữa muôn vàn ngã rẽ của cuộc đời, hạnh phúc lớn nhất là nắm tay đúng người, vào đúng thời khắc và cùng nhau đi đến bạc đầu.",
      quoteEn:
        "Of all the paths life could take, our greatest joy is walking hand in hand into forever together.",
      invitationIntro:
        "Trong niềm hân hoan của hai gia đình, chúng tôi trân trọng báo tin Lễ Thành Hôn của hai con và kính mời Quý khách cùng gia đình đến dự buổi tiệc rượu chung vui, nâng ly chúc phúc cho đôi uyên ương.",
      invitationIntroEn:
        "With joyful hearts, both families warmly invite you and your loved ones to join us in celebrating our wedding ceremony and sunset reception.",
      dressCodeNote:
        "Gợi ý trang phục tông kem (Beige), xanh biển nhạt (Dusty Blue) hoặc pastel nhẹ nhàng, chất liệu thoáng mát phù hợp không gian ngoài trời.",
      dressCodeNoteEn:
        "Suggested attire in soft beige, dusty blue, or airy pastels suited for an outdoor coastal celebration.",
      giftNote:
        "Sự hiện diện của Quý khách bên bờ biển chiều hôm ấy là món quà trọn vẹn nhất. Nếu ở xa không tiện tham dự, Quý khách có thể gửi lời chúc phúc tới đôi trẻ qua thông tin bên dưới.",
      giftNoteEn:
        "Your presence is our greatest gift. For loved ones celebrating from afar, blessings may be shared via the gift details below.",
      thankYouNote: "Xin trân trọng đón tiếp và cảm ơn!",
      thankYouNoteEn: "We cannot wait to celebrate with you!",
      defaultTimeline: [
        {
          time: "16:30",
          label: "Đón khách",
          labelEn: "Guest Welcome",
          desc: "Đón tiếp quý khách & chụp ảnh check-in hoàng hôn",
          descEn: "Welcome drinks & sunset photo check-in",
        },
        {
          time: "17:15",
          label: "Nghi thức hôn lễ",
          labelEn: "Vow Ceremony",
          desc: "Nghi thức trao lời hẹn ước trước hai họ và quan khách",
          descEn: "Wedding vows before family and friends",
        },
        {
          time: "18:00",
          label: "Khai tiệc",
          labelEn: "Reception Dinner",
          desc: "Nâng ly chúc mừng và thưởng thức tiệc cưới",
          descEn: "Champagne toast and wedding banquet",
        },
        {
          time: "19:30",
          label: "Giao lưu & Âm nhạc",
          labelEn: "Music & Photos",
          desc: "Giao lưu âm nhạc acoustic và chụp ảnh kỷ niệm",
          descEn: "Live acoustic music and keepsake photos",
        },
      ],
    },
  },
  {
    id: "n01-song-hy",
    layoutType: "songhy",
    code: "N01",
    name: "Song Hỷ Truyền Thống",
    nameEn: "Traditional Double Happiness",
    tag: "Cửa Đỏ Song Hỷ · Gia Tiên",
    tagEn: "Crimson Gates · Heritage Ceremony",
    description:
      "Mở đầu bằng cổng đỏ Song Hỷ tách đôi, khung chỉ vàng cung đình, thiệp báo hỷ 2 họ đối xứng.",
    descriptionEn:
      "Split crimson Double Happiness gates framed in royal gold with symmetrical two-family Vietnamese announcement cards.",
    pageBg: "#FDF6F2",
    envelopeBg: "#5E111C",
    envelopeCardBg: "#7D1626",
    envelopeFlapBg: "#64101D",
    envelopeBorder: "#D9B36C",
    flowerPrimary: "#E7C578",
    flowerSecondary: "#F5DDA3",
    flowerLeaf: "#C59B38",
    sealFrom: "#F5D78E",
    sealVia: "#D4A238",
    sealTo: "#946B14",
    accent: "#8F1D2C",
    accentDark: "#5E111C",
    accentSoft: "#FDF3EE",
    bannerBg: "#731522",
    headingFont: "font-display",
    defaultPhotos: {
      hero_photo: heroWedding,
      groom_photo: weddingCouple,
      bride_photo: galleryDining,
    },
    ceremonyTypes: ["LỄ THÀNH HÔN", "LỄ VU QUY", "LỄ TÂN HÔN"],
    layoutConfig: {
      envelopeStyle: "crimson-double-gate",
      heroVariant: "imperial-gold-frame",
      twoFamilyAlignment: "traditional-mirror",
      fontPair: "Cormorant Garamond + Be Vietnam Pro",
      hasCountdown: true,
      hasBankRevealToggle: false,
      supportsCustomMusic: true,
      dressCodePalette: ["#8F1D2C", "#D4A238", "#FAF4EC", "#2C2420"],
      sectionsOrder: [
        "song-hy-gate",
        "imperial-banner",
        "two-families",
        "ceremony-details",
        "timeline",
        "gallery",
        "rsvp",
        "gift-box",
      ],
    },
    defaultCopy: {
      ceremonyTitle: "LỄ THÀNH HÔN",
      ceremonyTitleEn: "TRADITIONAL WEDDING",
      envelopeGreeting: "SONG HỶ LÂM MÔN · TRÂN TRỌNG KÍNH MỜI",
      envelopeGreetingEn: "DOUBLE HAPPINESS · CORDIALLY INVITING",
      quote:
        "Trăm năm tình viên mãn, bạc đầu nghĩa phu thê — Hai họ kết duyên lành, kính báo tin vui ngày trọng đại.",
      quoteEn:
        "A hundred years of harmony and devotion — Two families unite in joy to celebrate our wedding day.",
      invitationIntro:
        "Hai gia đình chúng tôi trân trọng báo tin Lễ Thành Hôn của hai con và trân trọng kính mời Quý Ông/Bà, Cô/Bác cùng quý quyến bớt chút thời gian vàng ngọc đến dự buổi tiệc thân mật chung vui cùng gia đình.",
      invitationIntroEn:
        "Both families respectfully announce our children's wedding and cordially invite you and your family to honor us with your presence at our celebration.",
      dressCodeNote:
        "Trang phục lịch sự, áo dài truyền thống hoặc tông màu trang nhã (đỏ đô, vàng đồng, kem ngà, xanh đen). Kính mong quý khách đến sớm 15 phút trước giờ hành lễ.",
      dressCodeNoteEn:
        "Traditional Ao Dai or formal attire in burgundy, gold, ivory, or navy. Kindly arrive 15 minutes before the ceremony.",
      giftNote:
        "Sự hiện diện của Quý Ông/Bà, Cô/Bác và toàn thể quan khách là niềm vinh hạnh lớn lao của hai gia đình. Kính chúc Quý khách sức khỏe, bình an và vạn sự như ý.",
      giftNoteEn:
        "Your presence is the greatest honor to both families. Wishing you health, peace, and prosperity.",
      thankYouNote: "Hai gia đình trân trọng đón tiếp!",
      thankYouNoteEn: "With deepest gratitude from both families!",
      defaultTimeline: [
        {
          time: "08:30",
          label: "Lễ Gia Tiên & Rước Dâu",
          labelEn: "Ancestral Ceremony",
          desc: "Thực hiện nghi thức gia tiên trang trọng tại tư gia hai họ",
          descEn: "Traditional Vietnamese ancestral rites and bridal procession",
        },
        {
          time: "11:00",
          label: "Đón khách",
          labelEn: "Guest Reception",
          desc: "Đón tiếp quan khách & chụp ảnh lưu niệm tại sảnh tiệc",
          descEn: "Greeting guests and portrait photos at the banquet hall",
        },
        {
          time: "11:30",
          label: "Nghi thức Thành Hôn",
          labelEn: "Wedding Ceremony",
          desc: "Cử hành nghi lễ ra mắt hai họ và trao nhẫn cưới",
          descEn: "Formal introduction of both families and ring exchange",
        },
        {
          time: "12:00",
          label: "Khai tiệc",
          labelEn: "Banquet & Toast",
          desc: "Nâng ly cảm ơn quan khách và khai tiệc chiêu đãi",
          descEn: "Family toast and festive Vietnamese wedding banquet",
        },
      ],
    },
  },
  {
    id: "n02-editorial",
    layoutType: "editorial",
    code: "N02",
    name: "Tạp Chí Minimalist",
    nameEn: "Minimalist Editorial",
    tag: "AT01 · Bìa Tạp Chí Hiện Đại",
    tagEn: "AT01 · Modern Magazine Cover",
    description:
      "Bìa tạp chí tối giản đen trắng thanh lịch, ảnh Polaroid chú thích ngày và timeline 1px.",
    descriptionEn:
      "Sleek monochrome editorial magazine cover with dated Polaroid story cards and a crisp 1px timeline.",
    pageBg: "#FFFFFF",
    envelopeBg: "#F7F6F3",
    envelopeCardBg: "#FFFFFF",
    envelopeFlapBg: "#EFECE6",
    envelopeBorder: "#1F1B18",
    flowerPrimary: "#231F1C",
    flowerSecondary: "#78716C",
    flowerLeaf: "#44403C",
    sealFrom: "#292524",
    sealVia: "#1C1917",
    sealTo: "#0C0A09",
    accent: "#1C1917",
    accentDark: "#000000",
    accentSoft: "#F7F6F3",
    bannerBg: "#1C1917",
    headingFont: "font-display",
    defaultPhotos: {
      hero_photo: weddingCouple,
      groom_photo: galleryCeremony,
      bride_photo: galleryBouquet,
    },
    ceremonyTypes: ["LỄ THÀNH HÔN", "TIỆC BÁO HỶ"],
    layoutConfig: {
      envelopeStyle: "magazine-cover-flip",
      heroVariant: "monochrome-editorial",
      twoFamilyAlignment: "minimal-grid",
      fontPair: "Playfair Display + Be Vietnam Pro",
      hasCountdown: true,
      hasBankRevealToggle: false,
      supportsCustomMusic: true,
      dressCodePalette: ["#1C1917", "#F7F6F3", "#78716C", "#8C7A6B"],
      sectionsOrder: [
        "magazine-cover",
        "editorial-story",
        "two-families",
        "polaroid-gallery",
        "minimal-timeline",
        "rsvp",
        "gift-box",
      ],
    },
    defaultCopy: {
      ceremonyTitle: "LỄ THÀNH HÔN",
      ceremonyTitleEn: "THE WEDDING EDITION",
      envelopeGreeting: "THE WEDDING EDITION · TRÂN TRỌNG KÍNH MỜI",
      envelopeGreetingEn: "THE WEDDING EDITION · INVITING",
      quote:
        "Từ những khoảnh khắc giản đơn thường nhật, chúng mình viết tiếp chương đẹp nhất của thanh xuân mang tên Gia Đình.",
      quoteEn:
        "From quiet everyday moments, we begin our favorite chapter yet — forever as one.",
      invitationIntro:
        "Với tất cả niềm vui và sự trân trọng, hai gia đình cùng cô dâu chú rể kính mời Quý khách đến chung vui trong buổi tiệc mừng ngày cưới. Rất mong được đón tiếp và lưu giữ những khung hình kỷ niệm cùng bạn.",
      invitationIntroEn:
        "Together with our families, we joyfully invite you to celebrate our wedding evening and share unforgettable memories with us.",
      dressCodeNote:
        "Phong cách Minimalist thanh lịch: Đen (Black), Trắng ngà (Ivory), Xám ghi (Charcoal) hoặc Nâu tây (Mocha). Khuyến khích xác nhận RSVP sớm để sắp xếp bàn ngồi cùng nhóm bạn.",
      dressCodeNoteEn:
        "Modern minimalist palette: black, ivory, charcoal, or mocha. Please RSVP early so we can seat you with your favorite company.",
      giftNote:
        "Có mặt cùng tụi mình trong buổi tối ý nghĩa này là món quà tuyệt vời nhất. Mọi tấm lòng chúc phúc từ phương xa xin trân trọng ghi nhận qua mục Hộp Mừng Cưới bên dưới.",
      giftNoteEn:
        "Celebrating this evening together is the finest gift. Remote well-wishes may be shared through the wedding gift details below.",
      thankYouNote: "Hẹn gặp bạn trong đêm tiệc thật đáng nhớ!",
      thankYouNoteEn: "See you for an unforgettable evening!",
      defaultTimeline: [
        {
          time: "17:30",
          label: "Đón khách & Photobooth",
          labelEn: "Welcome & Photobooth",
          desc: "Check-in thảm đỏ, ký tên sổ lưu niệm và chụp ảnh Polaroid",
          descEn: "Arrival portraits, guestbook signing, and Polaroid snapshots",
        },
        {
          time: "18:30",
          label: "Lễ Thành Hôn",
          labelEn: "Ceremony",
          desc: "Nghi thức hôn lễ trên sân khấu cùng hai gia đình",
          descEn: "Stage ceremony alongside both families",
        },
        {
          time: "19:00",
          label: "Khai tiệc tối",
          labelEn: "Evening Banquet",
          desc: "Nâng ly chúc mừng và thưởng thức thực đơn tiệc tối",
          descEn: "Dinner service and celebratory toasts",
        },
        {
          time: "20:30",
          label: "Mini-game & After Party",
          labelEn: "Games & After Party",
          desc: "Giao lưu âm nhạc, trò chơi tương tác và chụp ảnh cùng bạn bè",
          descEn: "Interactive games, music, and evening celebrations",
        },
      ],
    },
  },
  {
    id: "n03-botanical-arch",
    layoutType: "botanical",
    code: "N03",
    name: "Vòm Hoa Botanical",
    nameEn: "Botanical Garden Arch",
    tag: "NA01 · Thiệp Vòm Sân Vườn",
    tagEn: "NA01 · Garden Arch Stationery",
    description:
      "Thiệp đứng hình cổng vòm hoa lá, ảnh cưới cắt vòm nghệ thuật và bộ đếm ngược vòng tròn.",
    descriptionEn:
      "Standing botanical arch card with organic sage foliage, arched wedding portraits, and a circular countdown.",
    pageBg: "#F6F8F4",
    envelopeBg: "#EEF3EB",
    envelopeCardBg: "#FAFDF8",
    envelopeFlapBg: "#DFEAD9",
    envelopeBorder: "#8FA88E",
    flowerPrimary: "#88A889",
    flowerSecondary: "#B8D0B9",
    flowerLeaf: "#4A634E",
    sealFrom: "#D8BE74",
    sealVia: "#B89A48",
    sealTo: "#7E6727",
    accent: "#4A634E",
    accentDark: "#2F4232",
    accentSoft: "#EEF3EB",
    bannerBg: "#3E5442",
    headingFont: "font-display",
    defaultPhotos: {
      hero_photo: galleryCeremony,
      groom_photo: galleryBouquet,
      bride_photo: galleryDining,
    },
    ceremonyTypes: ["LỄ TÂN HÔN", "LỄ THÀNH HÔN", "TIỆC BÁO HỶ"],
    layoutConfig: {
      envelopeStyle: "botanical-standing-arch",
      heroVariant: "foliage-arch-cutout",
      twoFamilyAlignment: "centered-organic",
      fontPair: "Cormorant Garamond + Be Vietnam Pro",
      hasCountdown: true,
      hasBankRevealToggle: false,
      supportsCustomMusic: true,
      dressCodePalette: ["#4A634E", "#B8D0B9", "#FAF7F0", "#C8B6A6"],
      sectionsOrder: [
        "arch-intro",
        "garden-hero",
        "two-families",
        "venue-ceremony",
        "countdown-timeline",
        "gallery",
        "rsvp",
        "gift-box",
      ],
    },
    defaultCopy: {
      ceremonyTitle: "LỄ TÂN HÔN",
      ceremonyTitleEn: "GARDEN WEDDING",
      envelopeGreeting: "GARDEN WEDDING · KÍNH MỜI",
      envelopeGreetingEn: "GARDEN WEDDING · INVITING",
      quote:
        "Tình yêu tựa khu vườn bốn mùa nở hoa — cần sự dịu dàng vun đắp mỗi ngày để xanh mãi cùng năm tháng.",
      quoteEn:
        "Love blooms like a timeless garden — nurtured with kindness and shared with the people we cherish most.",
      invitationIntro:
        "Trong không gian xanh mát và ấm cúng, hai gia đình trân trọng kính mời Quý khách cùng người thân đến chung vui lễ cưới, cùng chia sẻ bữa tiệc thân tình và chúc phúc cho hành trình mới của hai con.",
      invitationIntroEn:
        "Surrounded by greenery and sunlight, both families warmly invite you to share an intimate garden ceremony and luncheon with us.",
      dressCodeNote:
        "Ưu tiên gam màu thiên nhiên: Xanh rêu nhạt (Sage Green), Kem sữa (Cream), Nâu cát (Sand) hoặc Hồng phấn. Nên chọn giày đế xuồng/đế bằng thuận tiện di chuyển trên thảm cỏ.",
      dressCodeNoteEn:
        "Nature-inspired shades: sage green, cream, warm sand, or soft blush. Block heels or dressy flats are recommended for garden pathways.",
      giftNote:
        "Sự góp mặt ấm áp của Quý khách là niềm hạnh phúc lớn nhất của gia đình. Nếu chưa thể sắp xếp thời gian chung vui trực tiếp, xin gửi lời cảm ơn chân thành đến tình cảm của Quý khách.",
      giftNoteEn:
        "Your warm company means the world to our families. Thank you sincerely for every blessing sent near or far.",
      thankYouNote: "Hân hạnh đón tiếp trong khu vườn ngày vui!",
      thankYouNoteEn: "Warmly welcoming you to our garden celebration!",
      defaultTimeline: [
        {
          time: "10:30",
          label: "Đón khách & Tiệc trà",
          labelEn: "Garden Tea Welcome",
          desc: "Đón khách giữa khu vườn hoa, thưởng thức trà bánh nhẹ",
          descEn: "Arrival tea, pastries, and garden mingling",
        },
        {
          time: "11:15",
          label: "Nghi thức dưới vòm hoa",
          labelEn: "Garden Arch Ceremony",
          desc: "Cử hành hôn lễ và trao lời chúc phúc dưới vòm hoa tươi",
          descEn: "Wedding vows beneath the botanical floral arch",
        },
        {
          time: "11:45",
          label: "Khai tiệc trưa thân mật",
          labelEn: "Intimate Luncheon",
          desc: "Chung vui tiệc trưa ấm cúng cùng hai gia đình và bạn bè",
          descEn: "Relaxed family-style garden banquet",
        },
        {
          time: "13:15",
          label: "Tung hoa & Lưu niệm",
          labelEn: "Bouquet Toss & Photos",
          desc: "Tung hoa cưới và chụp ảnh kỷ niệm dưới nắng trưa",
          descEn: "Bouquet toss and group portraits in natural light",
        },
      ],
    },
  },
  {
    id: "n04-royal-ribbon",
    layoutType: "royal-ribbon",
    code: "N04",
    name: "Ruy-băng & Hoa Xanh Navy",
    nameEn: "Royal Navy Ribbon",
    tag: "Mới · Phong bì 2 cánh thắt nơ",
    tagEn: "New · Silk-Ribbon Bi-Fold Envelope",
    description:
      "Phong bì kem mở 2 cánh thắt nơ ruy-băng lụa, họa tiết hoa xanh navy cổ điển, tháp ly champagne và nút ẩn/hiện STK.",
    descriptionEn:
      "Bi-fold cream envelope tied with a silk ribbon, classic royal navy florals, champagne tower motif, and collapsible gift account card.",
    pageBg: "#FAF8F4",
    envelopeBg: "#F7F4EE",
    envelopeCardBg: "#F3EDE2",
    envelopeFlapBg: "#EAE1D3",
    envelopeBorder: "#D9CFC0",
    flowerPrimary: "#224578",
    flowerSecondary: "#6B82A3",
    flowerLeaf: "#1B365D",
    sealFrom: "#C4C9D2",
    sealVia: "#AEB5C0",
    sealTo: "#8A929E",
    accent: "#1B365D",
    accentDark: "#132744",
    accentSoft: "#F3F6FA",
    bannerBg: "#1B365D",
    headingFont: "font-display",
    defaultPhotos: {
      hero_photo: CLOUD_GALLERY[6],
      groom_photo: CLOUD_GALLERY[23],
      bride_photo: CLOUD_GALLERY[24],
    },
    ceremonyTypes: ["LỄ THÀNH HÔN", "LỄ VU QUY", "LỄ TÂN HÔN"],
    layoutConfig: {
      envelopeStyle: "bi-fold-silk-ribbon",
      heroVariant: "royal-navy-floral",
      twoFamilyAlignment: "classic-ballroom",
      fontPair: "Cormorant Garamond + Be Vietnam Pro",
      hasCountdown: true,
      hasBankRevealToggle: true,
      supportsCustomMusic: true,
      dressCodePalette: ["#1B365D", "#F3EDE2", "#D4B483", "#6B82A3"],
      sectionsOrder: [
        "ribbon-envelope",
        "royal-hero",
        "two-families",
        "ballroom-details",
        "timeline",
        "faq-dresscode",
        "rsvp",
        "collapsible-gift-box",
      ],
    },
    defaultCopy: {
      ceremonyTitle: "LỄ THÀNH HÔN",
      ceremonyTitleEn: "ROYAL WEDDING CELEBRATION",
      envelopeGreeting: "TRÂN TRỌNG KÍNH MỜI",
      envelopeGreetingEn: "HONOR OF YOUR PRESENCE",
      quote:
        "Một lời hứa sắt son trước sự chứng kiến của hai họ và những người thân yêu nhất — khởi đầu cho mái ấm vẹn tròn yêu thương.",
      quoteEn:
        "A lifelong promise spoken before family and dearest friends — celebrating the beginning of our forever.",
      invitationIntro:
        "Trân trọng kính mời Quý khách cùng quý gia đình đến tham dự Lễ Thành Hôn và Tiệc Chiêu Đãi mừng hạnh phúc của đôi uyên ương. Sự hiện diện của Quý khách là niềm vinh dự lớn của hai gia đình.",
      invitationIntroEn:
        "Together with our families, we request the honor of your presence at our formal wedding ceremony and grand ballroom reception.",
      dressCodeNote:
        "Trang phục dự tiệc trang trọng (Formal / Cocktail): Xanh Navy, Kem ngà, Vàng Champagne hoặc Pastel nhã nhặn. Kính mong tránh sắc trắng tinh dành riêng cho Cô dâu. Sảnh tiệc có bãi đỗ xe miễn phí.",
      dressCodeNoteEn:
        "Formal or cocktail attire in royal navy, ivory, champagne, or soft pastels. Kindly reserve pure white for the bride. Complimentary parking is available on-site.",
      giftNote:
        "Sự hiện diện của Quý khách là món quà quý giá nhất đối với gia đình chúng tôi. Thông tin tài khoản mừng cưới được ẩn gọn bên dưới để thuận tiện cho Quý khách ở xa muốn gửi lời chúc phúc.",
      giftNoteEn:
        "Your presence is the most meaningful gift. For guests wishing to send a gift from afar, bank details can be revealed cleanly below.",
      thankYouNote: "Trân trọng đón tiếp!",
      thankYouNoteEn: "With warmest regards!",
      defaultTimeline: [
        {
          time: "18:00",
          label: "Đón khách & Champagne",
          labelEn: "Champagne Reception",
          desc: "Đón tiếp quan khách tại tiền sảnh & thưởng thức rượu khai vị",
          descEn: "Ballroom foyer welcome and sparkling aperitifs",
        },
        {
          time: "19:00",
          label: "Lễ Thành Hôn & Tháp Rượu",
          labelEn: "Ceremony & Champagne Tower",
          desc: "Nghi thức hôn lễ trang trọng, cắt bánh và rót tháp champagne",
          descEn: "Grand entrance, vows, cake cutting, and champagne tower pour",
        },
        {
          time: "19:30",
          label: "Khai tiệc chiêu đãi",
          labelEn: "Gala Banquet",
          desc: "Nâng ly chúc phúc và thưởng thức tiệc cưới 5 sao",
          descEn: "Multi-course ballroom banquet and toasts",
        },
        {
          time: "21:00",
          label: "Tri ân & Tiễn khách",
          labelEn: "Farewell & Keepsakes",
          desc: "Chụp ảnh lưu niệm, trao quà cảm ơn và tiễn quan khách",
          descEn: "Group photos, wedding favors, and warm farewells",
        },
      ],
    },
  },
];

function localizeTemplate(template, lang = "vi") {
  const isEnglish = lang === "en";
  if (!isEnglish) return template;

  return {
    ...template,
    name: template.nameEn || template.name,
    tag: template.tagEn || template.tag,
    description: template.descriptionEn || template.description,
    defaultCopy: template.defaultCopy
      ? {
          ...template.defaultCopy,
          ceremonyTitle:
            template.defaultCopy.ceremonyTitleEn ||
            template.defaultCopy.ceremonyTitle,
          envelopeGreeting:
            template.defaultCopy.envelopeGreetingEn ||
            template.defaultCopy.envelopeGreeting,
          quote: template.defaultCopy.quoteEn || template.defaultCopy.quote,
          invitationIntro:
            template.defaultCopy.invitationIntroEn ||
            template.defaultCopy.invitationIntro,
          dressCodeNote:
            template.defaultCopy.dressCodeNoteEn ||
            template.defaultCopy.dressCodeNote,
          giftNote:
            template.defaultCopy.giftNoteEn || template.defaultCopy.giftNote,
          thankYouNote:
            template.defaultCopy.thankYouNoteEn ||
            template.defaultCopy.thankYouNote,
          defaultTimeline: (template.defaultCopy.defaultTimeline || []).map(
            (item) => ({
              ...item,
              label: item.labelEn || item.label,
              desc: item.descEn || item.desc,
            })
          ),
        }
      : undefined,
  };
}

export function getLocalizedInvitationTemplates(lang = "vi") {
  return INVITATION_TEMPLATES.map((template) =>
    localizeTemplate(template, lang)
  );
}

export function getInvitationTemplateById(id, lang = "vi") {
  const found =
    INVITATION_TEMPLATES.find((t) => t.id === id) || INVITATION_TEMPLATES[0];
  return localizeTemplate(found, lang);
}
