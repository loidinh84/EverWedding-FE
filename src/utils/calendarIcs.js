/**
 * Tiện ích YC10: Xuất lịch .ics (iCalendar RFC 5545), tạo liên kết Google Calendar
 * và cập nhật động thẻ Open Graph (Zalo / Messenger / Facebook) trên trang công khai.
 */

function escapeIcsText(value = "") {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function pad2(n) {
  return String(Math.max(0, Number(n) || 0)).padStart(2, "0");
}

function formatIcsLocalDateTime(date) {
  return (
    `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}` +
    `T${pad2(date.getHours())}${pad2(date.getMinutes())}${pad2(date.getSeconds())}`
  );
}

function formatIcsUtcStamp(date = new Date()) {
  return (
    `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}` +
    `T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`
  );
}

function parseBaseWeddingDate(weddingDateStr) {
  if (weddingDateStr) {
    const match = String(weddingDateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = new Date(weddingDateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }
  const fallback = new Date();
  fallback.setDate(fallback.getDate() + 30);
  return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate());
}

function resolveEventDayDate(baseDate, dayLabel = "") {
  const target = new Date(baseDate.getTime());
  const lower = String(dayLabel || "").toLowerCase();
  if (lower.includes("trước") || lower.includes("before") || lower.includes("rehearsal")) {
    target.setDate(target.getDate() - 1);
  } else if (
    lower.includes("sau") ||
    lower.includes("after") ||
    lower.includes("brunch")
  ) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

function parseTimeRange(timeStr = "18:00 - 21:00") {
  const matches = Array.from(String(timeStr || "").matchAll(/(\d{1,2})[:hH](\d{2})/g));
  const startH = matches[0] ? Math.min(23, Number(matches[0][1])) : 18;
  const startM = matches[0] ? Math.min(59, Number(matches[0][2])) : 0;

  let endH = matches[1] ? Math.min(23, Number(matches[1][1])) : Math.min(23, startH + 2);
  let endM = matches[1] ? Math.min(59, Number(matches[1][2])) : startM;

  if (endH < startH || (endH === startH && endM <= startM)) {
    endH = Math.min(23, startH + 2);
    endM = startM;
  }

  return { startH, startM, endH, endM };
}

export function buildEventDateRange(event, weddingDateStr) {
  const baseDate = parseBaseWeddingDate(weddingDateStr);
  const eventDay = resolveEventDayDate(baseDate, event?.day);
  const { startH, startM, endH, endM } = parseTimeRange(event?.time);

  const start = new Date(
    eventDay.getFullYear(),
    eventDay.getMonth(),
    eventDay.getDate(),
    startH,
    startM,
    0
  );
  const end = new Date(
    eventDay.getFullYear(),
    eventDay.getMonth(),
    eventDay.getDate(),
    endH,
    endM,
    0
  );
  return { start, end };
}

export function buildIcsContent({
  events = [],
  wedding = null,
  coupleNames = "EverWedding",
  siteUrl = "",
} = {}) {
  const dtStamp = formatIcsUtcStamp(new Date());
  const safeEvents =
    Array.isArray(events) && events.length > 0
      ? events
      : [
          {
            id: "main-wedding",
            day: "Ngày cưới chính thức",
            title: `Lễ Thành Hôn · ${coupleNames}`,
            time: "18:00 - 21:30",
            venue: wedding?.venue_name || "Sảnh tiệc cưới",
            description: `Trân trọng kính mời tham dự lễ thành hôn của ${coupleNames}.`,
          },
        ];

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EverWedding//Wedding Schedule YC10//VI",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(`Lịch cưới · ${coupleNames}`)}`,
    "X-WR-TIMEZONE:Asia/Ho_Chi_Minh",
  ];

  safeEvents.forEach((ev, idx) => {
    const { start, end } = buildEventDateRange(ev, wedding?.wedding_date);
    const uid = `${ev.id || `ev-${idx + 1}`}-${wedding?.slug || "everwedding"}@everwedding.vn`;
    const descParts = [
      ev.description || "",
      ev.dresscode ? `Trang phục (Dresscode): ${ev.dresscode}` : "",
      ev.audience ? `Đối tượng: ${ev.audience}` : "",
      siteUrl ? `Website cưới: ${siteUrl}` : "",
    ].filter(Boolean);

    const location = [ev.venue || wedding?.venue_name || "", wedding?.venue_address || ""]
      .filter(Boolean)
      .join(" - ");

    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;TZID=Asia/Ho_Chi_Minh:${formatIcsLocalDateTime(start)}`,
      `DTEND;TZID=Asia/Ho_Chi_Minh:${formatIcsLocalDateTime(end)}`,
      `SUMMARY:${escapeIcsText(`${ev.title || "Lễ cưới"} (${coupleNames})`)}`,
      `LOCATION:${escapeIcsText(location)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`,
      ...(siteUrl ? [`URL:${siteUrl}`] : []),
      "BEGIN:VALARM",
      "TRIGGER:-PT60M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Nhắc lịch trước 60 phút: ${ev.title || coupleNames}`)}`,
      "END:VALARM",
      "END:VEVENT"
    );
  });

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export function downloadIcsFile({
  events,
  wedding,
  coupleNames,
  siteUrl,
  filename,
}) {
  const content = buildIcsContent({ events, wedding, coupleNames, siteUrl });
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeSlug = String(wedding?.slug || "everwedding-schedule")
    .replace(/[^a-z0-9-_]+/gi, "-")
    .toLowerCase();
  link.href = url;
  link.download = filename || `${safeSlug}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildGoogleCalendarUrl({
  event,
  wedding,
  coupleNames = "EverWedding",
  siteUrl = "",
}) {
  const { start, end } = buildEventDateRange(event, wedding?.wedding_date);
  const dates = `${formatIcsLocalDateTime(start)}/${formatIcsLocalDateTime(end)}`;
  const title = `${event?.title || "Lễ Thành Hôn"} · ${coupleNames}`;
  const location = [
    event?.venue || wedding?.venue_name || "",
    wedding?.venue_address || "",
  ]
    .filter(Boolean)
    .join(" - ");
  const details = [
    event?.description || "",
    event?.dresscode ? `Trang phục: ${event.dresscode}` : "",
    siteUrl ? `Website cưới: ${siteUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates,
    details,
    location,
    ctz: "Asia/Ho_Chi_Minh",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function applyOpenGraphMeta({
  title,
  description,
  image,
  url,
  type = "website",
  siteName = "EverWedding",
}) {
  if (typeof document === "undefined") return;
  if (title) document.title = title;

  const setMeta = (attrName, attrValue, content) => {
    if (!content) return;
    let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
    if (!el) {
      el = document.createElement("meta");
      el.setAttribute(attrName, attrValue);
      document.head.appendChild(el);
    }
    el.setAttribute("content", content);
  };

  setMeta("name", "description", description);
  setMeta("property", "og:type", type);
  setMeta("property", "og:site_name", siteName);
  setMeta("property", "og:title", title);
  setMeta("property", "og:description", description);
  setMeta("property", "og:image", image);
  setMeta("property", "og:url", url);
  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", title);
  setMeta("name", "twitter:description", description);
  setMeta("name", "twitter:image", image);
}
