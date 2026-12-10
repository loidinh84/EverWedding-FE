import {
  Bed,
  CheckCircle2,
  Mail,
  MapPin,
  MessageSquare,
  Users,
} from "lucide-react";
import { CLOUD_ASSETS } from "../../../constants/cloudAssets";

const weddingCouple = CLOUD_ASSETS.WEDDING_COUPLE;
const galleryBouquet = CLOUD_ASSETS.GALLERY_BOUQUET;
const heroWedding = CLOUD_ASSETS.HERO_WEDDING;
const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;
const galleryDining = CLOUD_ASSETS.GALLERY_DINING;

export const QUICK_TEMPLATES = [
  {
    id: "text_blast",
    label: "Tin nhắn SMS",
    vietLabel: "Gửi hàng loạt",
    icon: MessageSquare,
    color: "text-[#8B5CF6]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "text",
    subject: "Tin nhắn thông báo tiệc cưới",
    headline: "Đám cưới của tụi mình sắp diễn ra!",
    message:
      "Chào bạn, ngày trọng đại của tụi mình sắp đến rồi! Mọi thông tin chi tiết về địa điểm và lịch trình đã được cập nhật đầy đủ trên trang cưới. Bạn nhớ ghé xem nhé!",
    buttonText: "Xem trang cưới & Lịch trình",
    linkUrl: "https://everweb.vn/wedding/event-info",
  },
  {
    id: "email",
    label: "Email thông báo",
    vietLabel: "Thư điện tử",
    icon: Mail,
    color: "text-[#F97316]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "email",
    subject: "Tin tức mới nhất về ngày vui của tụi mình",
    headline: "Chúng mình rất vui được chia sẻ thông tin này đến bạn",
    message:
      "Tụi mình vô cùng hạnh phúc khi được chuẩn bị cho ngày trọng đại. Rất mong sẽ được gặp gỡ và chia sẻ niềm vui trọn vẹn cùng bạn và gia đình trong ngày chung đôi sắp tới!",
    buttonText: "Xem chi tiết sự kiện",
    linkUrl: "https://everweb.vn/wedding/invitation",
  },
  {
    id: "collect_contacts",
    label: "Thu thập liên hệ",
    vietLabel: "Xin SĐT & địa chỉ",
    icon: Users,
    color: "text-[#F43F5E]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "both",
    subject: "Cập nhật địa chỉ nhận thiệp cưới",
    headline: "Hãy gửi thông tin để tụi mình gửi thiệp cưới đến bạn nhé!",
    message:
      "Để chuẩn bị chu đáo nhất cho ngày vui sắp tới, tụi mình đang hoàn thiện danh sách gửi thiệp mời. Bạn vui lòng dành 1 phút chia sẻ địa chỉ nhận thiệp và số điện thoại nhé.",
    buttonText: "Cập nhật địa chỉ nhận thiệp",
    linkUrl: "https://everweb.vn/contact-collector",
  },
  {
    id: "hotel",
    label: "Nhắc đặt khách sạn",
    vietLabel: "Phòng nghỉ ưu đãi",
    icon: Bed,
    color: "text-[#3B82F6]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "email",
    subject: "Gợi ý khách sạn & xe đưa đón tiệc cưới",
    headline: "Bạn đã đặt phòng khách sạn cho ngày cưới chưa?",
    message:
      "Tụi mình đã liên hệ với các khách sạn gần địa điểm tổ chức tiệc cưới để có chính sách giá ưu đãi nhất cho bạn bè và người thân. Hãy đặt phòng sớm trước khi hết chỗ nhé!",
    buttonText: "Xem danh sách khách sạn ưu đãi",
    linkUrl: "https://everweb.vn/accommodations",
  },
  {
    id: "stay_details",
    label: "Thông tin nơi ở",
    vietLabel: "Cập nhật lưu trú",
    icon: MapPin,
    color: "text-[#6366F1]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "email",
    subject: "Bạn đã đặt phòng chưa? - Cập nhật nơi ở",
    headline: "Cập nhật thông tin lưu trú của bạn",
    message:
      "Dù bạn đã đặt phòng hay vẫn đang lựa chọn, hãy chia sẻ thông tin nơi ở cùng tụi mình để tụi mình tiện sắp xếp xe đưa đón và tiếp đón chu đáo nhất nhé.",
    buttonText: "Chia sẻ nơi ở của bạn",
    linkUrl: "https://everweb.vn/stay-details",
  },
  {
    id: "rsvp_reminder",
    label: "Nhắc xác nhận RSVP",
    vietLabel: "Chốt khách tham dự",
    icon: CheckCircle2,
    color: "text-[#EC4899]",
    cardBg: "bg-[#F8F9FB] hover:bg-[#F2F4F8]",
    deliveryMethod: "both",
    subject: "Nhắc nhở xác nhận tham dự tiệc cưới",
    headline: "Đừng quên xác nhận tham dự trước ngày chốt tiệc nhé!",
    message:
      "Chỉ còn ít ngày nữa là đến hạn chốt danh sách số lượng khách và bàn tiệc. Bạn nhớ bấm xác nhận tham dự để tụi mình đón tiếp bạn thật chu đáo nhé!",
    buttonText: "Xác nhận tham dự (RSVP)",
    linkUrl: "https://everweb.vn/rsvp",
  },
];

export const PAPER_DIGITAL_CARDS = [
  { title: "Báo hỷ ngày cưới", subtitle: "Save the Date", image: heroWedding },
  { title: "Thiệp mời chính thức", subtitle: "Thiệp cưới đại lễ", image: weddingCouple },
  { title: "Sơ đồ & Chỉ đường", subtitle: "Hướng dẫn sảnh tiệc", image: galleryBouquet },
  { title: "Thực đơn & Lịch trình", subtitle: "Chi tiết ngày cưới", image: galleryDining },
  { title: "Thiệp cảm ơn", subtitle: "Tri ân khách mời", image: galleryCeremony },
  { title: "Biển đón & Lời chúc", subtitle: "Đón tiếp sảnh tiệc", image: heroWedding },
];

/**
 * Hằng số cấu hình mẫu tin mời (Email HTML, SMS, Zalo), nhóm người nhận và bộ biến động
 * cho phân hệ Nhắn tin & Gửi thiệp EverWedding-FE (EW-60 / EW-65).
 */

export const INITIAL_MESSAGING_CONFIG = {
  sentMessages: [],
  scheduledMessages: [],
  drafts: [],
};

export const MESSAGE_CHANNELS = [
  {
    id: "email",
    label: "Email HTML",
    labelEn: "HTML Email",
    supportsHtml: true,
    maxLength: null,
    description: "Gửi thiệp mời trang trọng, hỗ trợ nút mở thiệp 3D & RSVP",
    descriptionEn:
      "Formatted wedding email with 3D invitation and direct RSVP CTA buttons",
  },
  {
    id: "sms",
    label: "Tin nhắn SMS",
    labelEn: "SMS Text",
    supportsHtml: false,
    maxLength: 320,
    description: "Nhắc lịch nhanh qua số điện thoại di động của khách mời",
    descriptionEn: "Concise text reminder delivered directly to mobile numbers",
  },
  {
    id: "zalo",
    label: "Tin nhắn Zalo",
    labelEn: "Zalo Message",
    supportsHtml: false,
    maxLength: 1000,
    description: "Mẫu nội dung sao chép nhanh gửi bạn bè & nhóm gia đình trên Zalo",
    descriptionEn: "Ready-to-share message copy for friends and family Zalo chats",
  },
];

export const RECIPIENT_SEGMENTS = [
  {
    id: "all",
    label: "Toàn bộ khách mời",
    labelEn: "All Guests",
  },
  {
    id: "pending_rsvp",
    label: "Khách chưa phản hồi RSVP",
    labelEn: "Pending RSVP Guests",
  },
  {
    id: "attending",
    label: "Khách đã xác nhận tham dự",
    labelEn: "Confirmed Attending",
  },
  {
    id: "declined",
    label: "Khách không thể tham dự",
    labelEn: "Declined Guests",
  },
  {
    id: "missing_contact",
    label: "Khách thiếu SĐT hoặc Email",
    labelEn: "Missing Phone or Email",
  },
  {
    id: "groom_side",
    label: "Khách phía Nhà Trai",
    labelEn: "Groom's Family & Friends",
  },
  {
    id: "bride_side",
    label: "Khách phía Nhà Gái",
    labelEn: "Bride's Family & Friends",
  },
];

/**
 * Bộ biến động chuẩn hóa dùng chung cho Email HTML và mẫu tin nhắn (EW-60 / EW-65).
 */
export const EMAIL_TEMPLATE_VARIABLES = [
  {
    key: "groom_name",
    token: "{{groom_name}}",
    label: "Tên Chú Rể",
    labelEn: "Groom Name",
    sampleValue: "Quốc Bảo",
  },
  {
    key: "bride_name",
    token: "{{bride_name}}",
    label: "Tên Cô Dâu",
    labelEn: "Bride Name",
    sampleValue: "Minh Anh",
  },
  {
    key: "couple_names",
    token: "{{couple_names}}",
    label: "Tên cặp đôi",
    labelEn: "Couple Names",
    sampleValue: "Quốc Bảo & Minh Anh",
  },
  {
    key: "ceremony_title",
    token: "{{ceremony_title}}",
    label: "Danh xưng nghi lễ",
    labelEn: "Ceremony Title",
    sampleValue: "LỄ THÀNH HÔN",
  },
  {
    key: "guest_salutation",
    token: "{{guest_salutation}}",
    label: "Danh xưng khách mời",
    labelEn: "Guest Salutation",
    sampleValue: "Anh/Chị",
  },
  {
    key: "guest_name",
    token: "{{guest_name}}",
    label: "Họ tên khách mời",
    labelEn: "Guest Full Name",
    sampleValue: "Nguyễn Minh Tuấn",
  },
  {
    key: "wedding_date_display",
    token: "{{wedding_date_display}}",
    label: "Ngày giờ Dương lịch",
    labelEn: "Wedding Date & Time",
    sampleValue: "11:00 · Thứ Bảy, ngày 20 tháng 12 năm 2026",
  },
  {
    key: "lunar_date",
    token: "{{lunar_date}}",
    label: "Ngày Âm lịch",
    labelEn: "Lunar Date",
    sampleValue: "12 tháng 11 năm Bính Ngọ",
  },
  {
    key: "groom_parents",
    token: "{{groom_parents}}",
    label: "Song thân Nhà Trai",
    labelEn: "Groom's Parents",
    sampleValue: "Ông Nguyễn Quốc Hưng & Bà Phạm Thị Minh Châu",
  },
  {
    key: "bride_parents",
    token: "{{bride_parents}}",
    label: "Song thân Nhà Gái",
    labelEn: "Bride's Parents",
    sampleValue: "Ông Lê Văn Thành & Bà Đỗ Thị Thu Hà",
  },
  {
    key: "groom_address",
    token: "{{groom_address}}",
    label: "Địa chỉ Nhà Trai",
    labelEn: "Groom's Family Address",
    sampleValue: "Quận 3, TP. Hồ Chí Minh",
  },
  {
    key: "bride_address",
    token: "{{bride_address}}",
    label: "Địa chỉ Nhà Gái",
    labelEn: "Bride's Family Address",
    sampleValue: "Quận Phú Nhuận, TP. Hồ Chí Minh",
  },
  {
    key: "venue_name",
    token: "{{venue_name}}",
    label: "Địa điểm tổ chức",
    labelEn: "Venue Name",
    sampleValue: "Thảo Điền Garden Hall",
  },
  {
    key: "hall_name",
    token: "{{hall_name}}",
    label: "Tên sảnh tiệc",
    labelEn: "Banquet Hall",
    sampleValue: "Sảnh Hoa Mai",
  },
  {
    key: "venue_address",
    token: "{{venue_address}}",
    label: "Địa chỉ sảnh tiệc",
    labelEn: "Venue Address",
    sampleValue: "188 Nguyễn Văn Hưởng, Thảo Điền, TP. Thủ Đức",
  },
  {
    key: "map_url",
    token: "{{map_url}}",
    label: "Đường dẫn Google Maps",
    labelEn: "Google Maps URL",
    sampleValue: "https://maps.google.com/?q=Thao+Dien+Garden+Hall",
    isUrl: true,
  },
  {
    key: "dress_code",
    token: "{{dress_code}}",
    label: "Trang phục gợi ý",
    labelEn: "Dress Code",
    sampleValue: "Tông Kem, Xanh Navy hoặc Pastel nhã nhặn",
  },
  {
    key: "max_guests",
    token: "{{max_guests}}",
    label: "Số khách tối đa trên thiệp",
    labelEn: "Max Guests Allowed",
    sampleValue: "02",
  },
  {
    key: "invitation_url",
    token: "{{invitation_url}}",
    label: "Link thiệp điện tử 3D",
    labelEn: "3D Invitation URL",
    sampleValue: "https://everwedding.vn/invitation/sample-token",
    isUrl: true,
  },
  {
    key: "rsvp_url",
    token: "{{rsvp_url}}",
    label: "Link xác nhận RSVP",
    labelEn: "Public RSVP URL",
    sampleValue: "https://everwedding.vn/rsvp/quoc-bao-minh-anh",
    isUrl: true,
  },
  {
    key: "contact_form_url",
    token: "{{contact_form_url}}",
    label: "Link thu thập liên hệ",
    labelEn: "Collect Contacts URL",
    sampleValue: "https://everwedding.vn/contact/quoc-bao-minh-anh",
    isUrl: true,
  },
  {
    key: "wedding_site_url",
    token: "{{wedding_site_url}}",
    label: "Link Website cưới",
    labelEn: "Wedding Website URL",
    sampleValue: "https://everwedding.vn/w/quoc-bao-minh-anh",
    isUrl: true,
  },
  {
    key: "rsvp_deadline",
    token: "{{rsvp_deadline}}",
    label: "Hạn chót xác nhận RSVP",
    labelEn: "RSVP Deadline",
    sampleValue: "10/12/2026",
  },
  {
    key: "event_password",
    token: "{{event_password}}",
    label: "Mã bảo vệ sự kiện",
    labelEn: "Event Password",
    sampleValue: "Không yêu cầu",
  },
  {
    key: "attending_status_label",
    token: "{{attending_status_label}}",
    label: "Trạng thái RSVP",
    labelEn: "RSVP Status Label",
    sampleValue: "Vui vẻ nhận lời tham dự",
  },
  {
    key: "attending_count",
    token: "{{attending_count}}",
    label: "Tổng số khách tham dự",
    labelEn: "Confirmed Guest Count",
    sampleValue: "2",
  },
  {
    key: "dietary_note",
    token: "{{dietary_note}}",
    label: "Khẩu phần & Dị ứng",
    labelEn: "Meal & Allergy Notes",
    sampleValue: "Món mặn · Không dị ứng",
  },
  {
    key: "wish_message",
    token: "{{wish_message}}",
    label: "Lời chúc đã gửi",
    labelEn: "Guest Wishes",
    sampleValue: "Chúc hai bạn trăm năm hạnh phúc và luôn rạng rỡ!",
  },
];

/**
 * Bộ 03 mẫu Email HTML chuẩn responsive 600px, 100% inline CSS,
 * đồng bộ phông Cormorant Garamond + Be Vietnam Pro của EverWedding (EW-60 / EW-65).
 */
export const EMAIL_HTML_TEMPLATES = [
  {
    id: "official-invitation",
    category: "invitation",
    name: "Thiệp Mời Cưới Chính Thức",
    nameEn: "Official Wedding Invitation",
    subject:
      "[Thiệp Mời Cưới] Trân trọng kính mời {{guest_salutation}} {{guest_name}} dự {{ceremony_title}} {{groom_name}} & {{bride_name}}",
    subjectEn:
      "[Wedding Invitation] You are cordially invited to {{groom_name}} & {{bride_name}}'s Wedding",
    preheader:
      "Trân trọng kính mời {{guest_salutation}} {{guest_name}} đến chung vui trong {{ceremony_title}} của {{groom_name}} & {{bride_name}} vào {{wedding_date_display}}.",
    html: `<!DOCTYPE html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Thiệp Mời Cưới — {{couple_names}}</title>
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F4EFE8;">
    <tr>
      <td align="center" style="padding:32px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5DCCF;border-radius:18px;overflow:hidden;">
          <tr><td style="height:5px;background-color:#C29752;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td align="center" style="background-color:#1F1A17;padding:38px 30px 34px 30px;">
              <p style="margin:0 0 10px 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:10.5px;font-weight:600;letter-spacing:3.2px;text-transform:uppercase;color:#DFC28C;">EVERWEDDING &middot; THIỆP MỜI ĐIỆN TỬ</p>
              <p style="margin:0 0 12px 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12px;font-weight:500;letter-spacing:2px;text-transform:uppercase;color:#D7CFC5;">{{ceremony_title}}</p>
              <h1 style="margin:0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:38px;line-height:1.2;font-weight:600;color:#FFFFFF;">{{groom_name}} <span style="color:#DFC28C;font-style:italic;font-weight:400;">&amp;</span> {{bride_name}}</h1>
              <p style="margin:14px 0 12px 0;font-size:12px;color:#C29752;letter-spacing:6px;">&mdash; &#10022; &mdash;</p>
              <p style="margin:0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13.5px;font-weight:500;color:#EFE8DE;">{{wedding_date_display}}</p>
              <p style="margin:5px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12px;font-style:italic;color:#BDB2A4;">(Tức ngày {{lunar_date}})</p>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 36px 12px 36px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;color:#2E2621;line-height:1.8;font-size:14px;">
              <p style="margin:0 0 14px 0;font-size:15px;color:#1F1A17;">Trân trọng kính mời <strong style="color:#8C6D3F;">{{guest_salutation}} {{guest_name}}</strong>,</p>
              <p style="margin:0 0 14px 0;color:#4B423B;">Trong niềm hân hoan của hai gia đình, chúng tôi trân trọng báo tin vui và kính mời Quý khách cùng gia đình đến tham dự buổi tiệc rượu chung vui mừng <strong>{{ceremony_title}}</strong> của <strong>{{groom_name}}</strong> và <strong>{{bride_name}}</strong>.</p>
              <p style="margin:0;color:#4B423B;">Sự hiện diện của Quý khách là niềm vinh hạnh lớn lao và là lời chúc phúc ý nghĩa nhất cho chặng đường trăm năm của đôi uyên ương.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 36px 8px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#FAF7F2;border:1px solid #EAE0D2;border-radius:14px;">
                <tr>
                  <td width="50%" valign="top" style="padding:18px 16px;border-right:1px solid #EAE0D2;text-align:center;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;">
                    <p style="margin:0 0 6px 0;font-size:10.5px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#8C6D3F;">NHÀ TRAI</p>
                    <p style="margin:0;font-size:13px;line-height:1.6;color:#1F1A17;font-weight:600;">{{groom_parents}}</p>
                    <p style="margin:6px 0 0 0;font-size:11.5px;line-height:1.5;color:#6E6359;">{{groom_address}}</p>
                  </td>
                  <td width="50%" valign="top" style="padding:18px 16px;text-align:center;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;">
                    <p style="margin:0 0 6px 0;font-size:10.5px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#8C6D3F;">NHÀ GÁI</p>
                    <p style="margin:0;font-size:13px;line-height:1.6;color:#1F1A17;font-weight:600;">{{bride_parents}}</p>
                    <p style="margin:6px 0 0 0;font-size:11.5px;line-height:1.5;color:#6E6359;">{{bride_address}}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:14px 36px 24px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#FFFFFF;border:1px solid #E5DCCF;border-left:4px solid #C29752;border-radius:12px;">
                <tr>
                  <td style="padding:20px 22px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13.5px;line-height:1.8;color:#2E2621;">
                    <p style="margin:0 0 10px 0;font-size:11px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:#8C6D3F;">THÔNG TIN HÔN LỄ &amp; TIỆC CƯỚI</p>
                    <p style="margin:0 0 6px 0;"><strong>Thời gian:</strong> {{wedding_date_display}} <em style="color:#6E6359;">({{lunar_date}})</em></p>
                    <p style="margin:0 0 6px 0;"><strong>Địa điểm:</strong> {{venue_name}} &mdash; {{hall_name}}</p>
                    <p style="margin:0 0 6px 0;"><strong>Địa chỉ:</strong> {{venue_address}}</p>
                    <p style="margin:0 0 6px 0;"><strong>Số khách trên thiệp:</strong> Tối đa {{max_guests}} người</p>
                    <p style="margin:0;"><strong>Trang phục gợi ý:</strong> {{dress_code}}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:2px 36px 12px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr><td align="center" bgcolor="#1F1A17" style="border-radius:999px;"><a href="{{invitation_url}}" target="_blank" style="display:inline-block;padding:14px 36px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">Mở Thiệp Mời Điện Tử 3D</a></td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:4px 36px 24px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr><td align="center" style="border:1.5px solid #C29752;border-radius:999px;background-color:#FAF7F2;"><a href="{{rsvp_url}}" target="_blank" style="display:inline-block;padding:11px 30px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13px;font-weight:600;color:#8C6D3F;text-decoration:none;">Xác Nhận Tham Dự (RSVP)</a></td></tr>
              </table>
              <p style="margin:14px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12px;color:#786E65;">Vui lòng xác nhận tham dự trước ngày <strong style="color:#2E2621;">{{rsvp_deadline}}</strong> để gia đình đón tiếp chu đáo nhất.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 36px 24px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F8F5F0;border-radius:12px;">
                <tr>
                  <td style="padding:14px 18px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12.5px;line-height:1.7;color:#574E47;text-align:center;">
                    <p style="margin:0 0 6px 0;">Mã bảo vệ thiệp (nếu sự kiện yêu cầu): <strong style="color:#1F1A17;">{{event_password}}</strong></p>
                    <p style="margin:0;"><a href="{{map_url}}" target="_blank" style="color:#8C6D3F;font-weight:600;text-decoration:underline;">Xem bản đồ Google Maps</a> &nbsp;&middot;&nbsp; <a href="{{wedding_site_url}}" target="_blank" style="color:#8C6D3F;font-weight:600;text-decoration:underline;">Xem Website Cưới</a></p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:#FAF7F2;padding:20px 24px;border-top:1px solid #EAE0D2;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:11.5px;color:#786E65;">
              <p style="margin:0 0 4px 0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:17px;font-style:italic;font-weight:600;color:#2E2621;">Trân trọng đón tiếp &mdash; {{couple_names}}</p>
              <p style="margin:0;">Gửi qua nền tảng tổ chức đám cưới thông minh <strong>EverWedding</strong></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
  {
    id: "collect-contacts",
    category: "contacts",
    name: "Thu Thập Thông Tin Liên Hệ (Save The Date)",
    nameEn: "Save The Date & Collect Contacts",
    subject:
      "[Save The Date] {{couple_names}} nhờ {{guest_salutation}} {{guest_name}} cập nhật địa chỉ nhận thiệp cưới",
    subjectEn:
      "[Save The Date] {{couple_names}} would love your mailing details for their wedding invitation",
    preheader:
      "{{couple_names}} đang chuẩn bị ngày vui! Nhờ bạn dành 30 giây điền nhanh SĐT & địa chỉ nhận thiệp nhé.",
    html: `<!DOCTYPE html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Cập Nhật Thông Tin Nhận Thiệp Cưới — {{couple_names}}</title>
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F4EFE8;">
    <tr>
      <td align="center" style="padding:32px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5DCCF;border-radius:18px;overflow:hidden;">
          <tr><td style="height:5px;background-color:#3B52DE;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td align="center" style="background-color:#FAF7F2;padding:34px 30px 28px 30px;border-bottom:1px solid #EAE0D2;">
              <p style="margin:0 0 10px 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:10.5px;font-weight:700;letter-spacing:2.8px;text-transform:uppercase;color:#8C6D3F;">SAVE THE DATE &middot; CẬP NHẬT LIÊN HỆ</p>
              <h1 style="margin:0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:36px;line-height:1.22;font-weight:600;color:#1F1A17;">{{couple_names}}</h1>
              <p style="margin:12px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13px;color:#6E6359;">Dự kiến ngày vui: <strong style="color:#1F1A17;">{{wedding_date_display}}</strong></p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 36px 16px 36px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:14px;line-height:1.8;color:#3D352F;">
              <p style="margin:0 0 14px 0;font-size:15px;color:#1F1A17;">Thân gửi <strong style="color:#3B52DE;">{{guest_salutation}} {{guest_name}}</strong>,</p>
              <p style="margin:0 0 14px 0;">Chúng mình đang tất bật chuẩn bị cho ngày trọng đại sắp tới và rất mong được gửi tận tay Quý khách tấm thiệp mời trang trọng nhất.</p>
              <p style="margin:0 0 20px 0;">Nhờ bạn dành khoảng <strong>30 giây</strong> cập nhật họ tên, số điện thoại và địa chỉ nhận thiệp qua biểu mẫu bên dưới để gia đình tiện gửi thiệp giấy cũng như thiệp điện tử sớm nhất nhé!</p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#FAF7F2;border:1px solid #EAE0D2;border-radius:12px;">
                <tr>
                  <td style="padding:18px 22px;font-size:13px;line-height:1.8;color:#4B423B;">
                    <p style="margin:0 0 6px 0;font-weight:700;color:#1F1A17;">Thông tin cần điền nhanh:</p>
                    <p style="margin:0;">&bull;&nbsp; <strong>Họ và tên đầy đủ</strong> — để in chuẩn xác lên bao thư thiệp cưới</p>
                    <p style="margin:0;">&bull;&nbsp; <strong>Số điện thoại di động</strong> — để liên hệ giao thiệp &amp; nhắc lịch</p>
                    <p style="margin:0;">&bull;&nbsp; <strong>Địa chỉ nhận thiệp giấy &amp; Email</strong> — gửi kèm thiệp điện tử 3D</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 36px 28px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr><td align="center" bgcolor="#1F1A17" style="border-radius:999px;"><a href="{{contact_form_url}}" target="_blank" style="display:inline-block;padding:14px 36px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13.5px;font-weight:600;color:#FFFFFF;text-decoration:none;">Cập Nhật Thông Tin Nhận Thiệp</a></td></tr>
              </table>
              <p style="margin:14px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12px;color:#786E65;">Thông tin của bạn được bảo mật và chỉ dùng để gửi thiệp mời cưới từ {{couple_names}}.</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:#FAF7F2;padding:20px 24px;border-top:1px solid #EAE0D2;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:11.5px;color:#786E65;">
              <p style="margin:0 0 4px 0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:17px;font-style:italic;font-weight:600;color:#2E2621;">Cảm ơn tình cảm của bạn &mdash; {{couple_names}}</p>
              <p style="margin:0;">Được gửi qua hệ thống <strong>EverWedding</strong></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
  {
    id: "rsvp-confirmation-reminder",
    category: "rsvp",
    name: "Xác Nhận Phản Hồi RSVP & Nhắc Lịch",
    nameEn: "RSVP Confirmation & Event Reminder",
    subject:
      "[Xác nhận RSVP] Cảm ơn {{guest_salutation}} {{guest_name}} đã phản hồi lễ cưới {{couple_names}}",
    subjectEn:
      "[RSVP Confirmed] Thank you {{guest_name}} for responding to {{couple_names}}'s wedding",
    preheader:
      "Hệ thống đã ghi nhận phản hồi RSVP của bạn cho lễ cưới {{couple_names}} vào {{wedding_date_display}}.",
    html: `<!DOCTYPE html>
<html lang="vi" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Xác Nhận Tham Dự (RSVP) — {{couple_names}}</title>
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,400&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#F4EFE8;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F4EFE8;">
    <tr>
      <td align="center" style="padding:32px 14px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #E5DCCF;border-radius:18px;overflow:hidden;">
          <tr><td style="height:5px;background-color:#0F766E;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr>
            <td align="center" style="background-color:#1F1A17;padding:34px 30px 28px 30px;">
              <p style="margin:0 0 10px 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:10.5px;font-weight:600;letter-spacing:2.8px;text-transform:uppercase;color:#99F6E4;">XÁC NHẬN PHẢN HỒI RSVP &middot; NHẮC LỊCH</p>
              <h1 style="margin:0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:36px;line-height:1.22;font-weight:600;color:#FFFFFF;">{{couple_names}}</h1>
              <p style="margin:10px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13px;color:#D7CFC5;">{{wedding_date_display}} &middot; {{venue_name}}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:30px 36px 14px 36px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:14px;line-height:1.8;color:#3D352F;">
              <p style="margin:0 0 12px 0;font-size:15px;color:#1F1A17;">Kính gửi <strong style="color:#0F766E;">{{guest_salutation}} {{guest_name}}</strong>,</p>
              <p style="margin:0;">Hệ thống EverWedding đã ghi nhận phản hồi xác nhận tham dự (RSVP) của Quý khách cho <strong>{{ceremony_title}}</strong> của <strong>{{couple_names}}</strong>:</p>
            </td>
          </tr>
          <tr>
            <td style="padding:10px 36px 22px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#FAF7F2;border:1px solid #EAE0D2;border-radius:14px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13.5px;color:#2E2621;">
                <tr><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;width:40%;color:#6E6359;">Trạng thái tham dự</td><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;font-weight:700;color:#0F766E;">{{attending_status_label}}</td></tr>
                <tr><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;color:#6E6359;">Tổng số khách</td><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;font-weight:600;">{{attending_count}} người</td></tr>
                <tr><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;color:#6E6359;">Khẩu phần &amp; Dị ứng</td><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;">{{dietary_note}}</td></tr>
                <tr><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;color:#6E6359;">Thời gian hôn lễ</td><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;">{{wedding_date_display}} ({{lunar_date}})</td></tr>
                <tr><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;color:#6E6359;">Địa điểm &amp; Sảnh tiệc</td><td style="padding:13px 18px;border-bottom:1px solid #EAE0D2;">{{venue_name}} &mdash; {{hall_name}}<br /><span style="font-size:12px;color:#6E6359;">{{venue_address}}</span></td></tr>
                <tr><td style="padding:13px 18px;color:#6E6359;">Lời chúc đã gửi</td><td style="padding:13px 18px;font-style:italic;color:#4B423B;">&ldquo;{{wish_message}}&rdquo;</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:4px 36px 24px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" bgcolor="#0F766E" style="border-radius:999px;"><a href="{{map_url}}" target="_blank" style="display:inline-block;padding:12px 26px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13px;font-weight:600;color:#FFFFFF;text-decoration:none;">Chỉ Đường Google Maps</a></td>
                  <td width="12">&nbsp;</td>
                  <td align="center" style="border:1.5px solid #1F1A17;border-radius:999px;background-color:#FFFFFF;"><a href="{{rsvp_url}}" target="_blank" style="display:inline-block;padding:10.5px 22px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:13px;font-weight:600;color:#1F1A17;text-decoration:none;">Cập Nhật Lại RSVP</a></td>
                </tr>
              </table>
              <p style="margin:14px 0 0 0;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12px;color:#786E65;">Nếu có thay đổi lịch trình, Quý khách có thể cập nhật lại trước ngày <strong style="color:#2E2621;">{{rsvp_deadline}}</strong>.</p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 36px 26px 36px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background-color:#F0FDF9;border:1px solid #CCFBF1;border-radius:12px;">
                <tr><td style="padding:14px 18px;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:12.5px;line-height:1.7;color:#115E59;"><strong>Lưu ý đón tiếp:</strong> Kính mong Quý khách có mặt trước giờ khai lễ 15&ndash;20 phút để đón tiếp, chụp ảnh lưu niệm tại sảnh và ổn định chỗ ngồi.</td></tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="background-color:#FAF7F2;padding:20px 24px;border-top:1px solid #EAE0D2;font-family:'Be Vietnam Pro','Segoe UI',Tahoma,sans-serif;font-size:11.5px;color:#786E65;">
              <p style="margin:0 0 4px 0;font-family:'Cormorant Garamond','Times New Roman',serif;font-size:17px;font-style:italic;font-weight:600;color:#2E2621;">Hẹn gặp Quý khách trong ngày vui &mdash; {{couple_names}}</p>
              <p style="margin:0;"><a href="{{wedding_site_url}}" target="_blank" style="color:#8C6D3F;font-weight:600;text-decoration:underline;">Xem Website Cưới</a> &nbsp;&middot;&nbsp; Gửi tự động từ <strong>EverWedding</strong></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
  },
];

/**
 * 06 mẫu tin nhắn nhanh (Email / SMS / Zalo) chuẩn phong tục cưới hỏi Việt Nam & song ngữ VI/EN.
 */
export const MESSAGE_TEMPLATES = [
  {
    id: "invite_formal",
    category: "invitation",
    channel: "email",
    emailTemplateId: "official-invitation",
    name: "Thiệp mời trang trọng (Họ hàng & Khách VIP)",
    nameEn: "Formal Invitation (Family & VIP)",
    subject:
      "[Thiệp Mời Cưới] Trân trọng kính mời {{guest_salutation}} {{guest_name}} dự {{ceremony_title}} {{couple_names}}",
    subjectEn:
      "[Wedding Invitation] Cordially inviting {{guest_name}} to {{couple_names}}'s Wedding",
    body: "Trân trọng kính mời {{guest_salutation}} {{guest_name}} cùng gia đình đến dự buổi tiệc rượu chung vui mừng {{ceremony_title}} của {{couple_names}} vào lúc {{wedding_date_display}} (tức {{lunar_date}}) tại {{venue_name}} ({{venue_address}}).\n\nMở thiệp điện tử 3D: {{invitation_url}}\nXác nhận tham dự (RSVP): {{rsvp_url}}",
    bodyEn:
      "We respectfully invite {{guest_name}} and family to celebrate the wedding of {{couple_names}} on {{wedding_date_display}} at {{venue_name}} ({{venue_address}}).\n\nOpen 3D Invitation: {{invitation_url}}\nConfirm RSVP: {{rsvp_url}}",
  },
  {
    id: "invite_friends",
    category: "invitation",
    channel: "zalo",
    emailTemplateId: "official-invitation",
    name: "Tin mời thân mật (Bạn bè & Đồng nghiệp)",
    nameEn: "Warm Invitation (Friends & Colleagues)",
    subject: "Thân mời {{guest_name}} đến chung vui ngày cưới {{couple_names}}",
    subjectEn: "You're invited to {{couple_names}}'s Big Day!",
    body: "Chào {{guest_salutation}} {{guest_name}} ơi! Tụi mình là {{couple_names}} đây. Trân trọng thân mời bạn đến nâng ly chung vui trong lễ cưới của tụi mình vào {{wedding_date_display}} tại {{venue_name}}.\n\nXem thiệp điện tử xinh xắn tại đây nhé: {{invitation_url}}\nNhớ xác nhận tham dự trước {{rsvp_deadline}} để tụi mình xếp bàn cùng hội bạn thân nha: {{rsvp_url}}",
    bodyEn:
      "Hi {{guest_name}}! We're getting married and would love to celebrate with you on {{wedding_date_display}} at {{venue_name}}.\n\nView our 3D invitation: {{invitation_url}}\nPlease RSVP by {{rsvp_deadline}}: {{rsvp_url}}",
  },
  {
    id: "collect_contacts",
    category: "contacts",
    channel: "email",
    emailTemplateId: "collect-contacts",
    name: "Xin địa chỉ & SĐT gửi thiệp (Save The Date)",
    nameEn: "Collect Mailing Address & Phone",
    subject:
      "[Save The Date] {{couple_names}} nhờ bạn cập nhật địa chỉ nhận thiệp cưới",
    subjectEn: "[Save The Date] Share your address for {{couple_names}}'s wedding",
    body: "Thân gửi {{guest_salutation}} {{guest_name}}, {{couple_names}} đang chuẩn bị cho ngày cưới vào {{wedding_date_display}}. Nhờ bạn dành 30 giây điền địa chỉ nhận thiệp giấy và SĐT tại đường dẫn sau nhé: {{contact_form_url}}",
    bodyEn:
      "Hi {{guest_name}}, we are preparing for our wedding on {{wedding_date_display}} and would love to send you an invitation! Please update your address here: {{contact_form_url}}",
  },
  {
    id: "rsvp_reminder",
    category: "rsvp",
    channel: "sms",
    emailTemplateId: "rsvp-confirmation-reminder",
    name: "Nhắc xác nhận RSVP trước hạn chót",
    nameEn: "RSVP Deadline Reminder",
    subject: "Nhắc nhẹ xác nhận tham dự lễ cưới {{couple_names}}",
    subjectEn: "Friendly RSVP Reminder — {{couple_names}}",
    body: "Chào {{guest_salutation}} {{guest_name}}, sắp đến hạn chốt bàn tiệc ({{rsvp_deadline}}) cho lễ cưới {{couple_names}} ngày {{wedding_date_display}}. Nhờ bạn xác nhận tham dự & chọn khẩu phần ăn giúp tụi mình tại: {{rsvp_url}}",
    bodyEn:
      "Hi {{guest_name}}, our RSVP deadline ({{rsvp_deadline}}) is coming up for {{couple_names}}'s wedding on {{wedding_date_display}}. Please confirm here: {{rsvp_url}}",
  },
  {
    id: "day_before_reminder",
    category: "reminder",
    channel: "sms",
    emailTemplateId: "rsvp-confirmation-reminder",
    name: "Nhắc lịch & bản đồ trước ngày cưới 24 giờ",
    nameEn: "24-Hour Event & Map Reminder",
    subject: "Hẹn gặp bạn ngày mai tại lễ cưới {{couple_names}}!",
    subjectEn: "See you tomorrow at {{couple_names}}'s wedding!",
    body: "Hẹn gặp {{guest_salutation}} {{guest_name}} vào {{wedding_date_display}} tại {{venue_name}} ({{hall_name}}, {{venue_address}}). Kính mong bạn đến sớm 15 phút chụp ảnh check-in nhé! Bản đồ chỉ đường: {{map_url}}",
    bodyEn:
      "Can't wait to see you tomorrow at {{wedding_date_display}} at {{venue_name}} ({{venue_address}}). Directions: {{map_url}}",
  },
  {
    id: "post_wedding_thanks",
    category: "thank_you",
    channel: "zalo",
    emailTemplateId: null,
    name: "Lời cảm ơn sau tiệc cưới",
    nameEn: "Post-Wedding Thank You Note",
    subject: "Lời cảm ơn chân thành từ {{couple_names}}",
    subjectEn: "A heartfelt thank you from {{couple_names}}",
    body: "{{couple_names}} cùng hai gia đình xin gửi lời cảm ơn chân thành nhất đến {{guest_salutation}} {{guest_name}} đã đến chung vui và gửi những lời chúc tốt đẹp trong ngày trọng đại của tụi mình. Mời bạn xem lại album ảnh cưới tại: {{wedding_site_url}}",
    bodyEn:
      "Thank you from the bottom of our hearts, {{guest_name}}, for celebrating our wedding day with us! Relive the memories in our wedding gallery: {{wedding_site_url}}",
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function sanitizeHref(value) {
  const raw = String(value || "").trim();
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(raw)) {
    return escapeHtml(raw);
  }
  return "#";
}

const VARIABLE_META_BY_KEY = Object.fromEntries(
  EMAIL_TEMPLATE_VARIABLES.map((v) => [v.key, v])
);

export function getEmailTemplateById(id) {
  return (
    EMAIL_HTML_TEMPLATES.find((tpl) => tpl.id === id) || EMAIL_HTML_TEMPLATES[0]
  );
}

/**
 * Thay thế các biến {{variable}} trong chuỗi HTML Email an toàn chống XSS.
 */
export function renderEmailTemplate(
  templateOrHtml,
  variables = {},
  { useSampleFallback = false } = {}
) {
  const sourceHtml =
    typeof templateOrHtml === "string"
      ? templateOrHtml
      : templateOrHtml?.html || "";

  return sourceHtml.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    const meta = VARIABLE_META_BY_KEY[key];
    const hasCustomValue =
      variables[key] !== undefined &&
      variables[key] !== null &&
      String(variables[key]).trim() !== "";

    if (!hasCustomValue && !useSampleFallback) {
      return match;
    }

    const rawVal = hasCustomValue ? variables[key] : meta?.sampleValue ?? "";
    return meta?.isUrl ? sanitizeHref(rawVal) : escapeHtml(rawVal);
  });
}

export function getLocalizedMessageTemplates(lang = "vi") {
  const isEnglish = lang === "en";
  return MESSAGE_TEMPLATES.map((tpl) => ({
    ...tpl,
    name: isEnglish ? tpl.nameEn || tpl.name : tpl.name,
    subject: isEnglish ? tpl.subjectEn || tpl.subject : tpl.subject,
    body: isEnglish ? tpl.bodyEn || tpl.body : tpl.body,
  }));
}
