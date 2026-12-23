/**
 * Pure chatbot PII masking preview & response latency SLA helpers for EverWedding-FE.
 * Ensures sensitive Phone/Email/Bank Account/ID numbers are never persisted in browser
 * sessionStorage and response latency badges follow the <= 5s SLA threshold.
 */

export const RESPONSE_SLA_MS = 5000;

export const PII_TOKEN_REGEX =
  /\[(?:PHONE|EMAIL|BANK_ACCOUNT|ID)_REDACTED\]/g;

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g;

const VN_PHONE_REGEX =
  /(?<![\d])(?:\(\s*\+84\s*\)[\s.-]?|\+84[\s.-]?|84[\s-]?|0)(?:3|5|7|8|9)(?:[\s.-]?\d){8}(?!\d|[.,]\d|\s*(?:đ\b|đồng|dong|vnd|vnđ|trieu|triệu|tr\b|nghin|nghìn|ngàn|ngan|k\b))|(?<![\d])\(\s*0(?:3|5|7|8|9)\d{1,2}\s*\)[\s.-]?\d{3,4}[\s.-]?\d{3,4}(?!\d)|(?<![\d])(?:\+84[\s.-]?|0)2\d(?:[\s.-]?\d){8}(?!\d|[.,]\d|\s*(?:đ\b|đồng|dong|vnd|vnđ|trieu|triệu|nghin|nghìn|k\b))/gi;

const CARD_NUMBER_REGEX =
  /(?<!\d)(?:\d{4}[\s.-]){3}\d{4}(?!\d)|(?<!\d)\d{16}(?!\d)/g;

const BANK_NAME_PATTERN =
  "vietcombank|vcb|techcombank|tcb|mbbank|mb\\s*bank|acb|bidv|vietinbank|tpbank|vpbank|sacombank|agribank|vib|ocb|hdbank|shb|msb|seabank|eximbank|nam\\s*a\\s*bank|lpbank|abbank|pvcombank|scb|ncb|bvbank|timo|cake|vietqr|napas|shinhan|woori|hsbc|uob|cimb";

const BANK_ACCOUNT_CONTEXT_REGEX = new RegExp(
  `((?:số\\s*tài\\s*khoản|so\\s*tai\\s*khoan|tài\\s*khoản|tai\\s*khoan|\\bstk\\b|account\\s*(?:no\\.?|number)?|chuyển\\s*khoản|chuyen\\s*khoan|chuyển\\s*tiền|chuyen\\s*tien|nhận\\s*tiền|nhan\\s*tien|ngân\\s*hàng|ngan\\s*hang|\\b(?:${BANK_NAME_PATTERN})\\b)(?:[^\\d\\n.,;!?]{0,45}?))(\\d[\\d\\s.\\-]{7,20}\\d)(?!\\d|\\s*(?:đ\\b|đồng|dong|vnd|vnđ|trieu|triệu|tr\\b|nghin|nghìn|ngan|ngàn|k\\b|usd|\\$))`,
  "gi"
);

const BANK_ACCOUNT_SUFFIX_REGEX = new RegExp(
  `(?<!\\d)(\\d[\\d\\s.\\-]{7,20}\\d)(\\s*(?:[-–—|/(\\[,]\\s*)?\\b(?:${BANK_NAME_PATTERN})\\b)`,
  "gi"
);

const ID_NUMBER_CONTEXT_REGEX =
  /((?:cccd|cmnd|căn\s*cước(?:\s*công\s*dân)?|can\s*cuoc(?:\s*cong\s*dan)?|chứng\s*minh(?:\s*nhân\s*dân)?|chung\s*minh(?:\s*nhan\s*dan)?|id\s*number)(?:[^\d\n.,;!?]{0,35}?))(\d{9}|\d{12})\b/gi;

const DOT_THOUSANDS_MONEY_REGEX = /^\d{1,3}(?:\.\d{3}){2,}$/;
const EXPLICIT_ACCOUNT_OR_BANK_PREFIX_REGEX = new RegExp(
  `số\\s*tài\\s*khoản|so\\s*tai\\s*khoan|tài\\s*khoản|tai\\s*khoan|\\bstk\\b|account|\\b(?:${BANK_NAME_PATTERN})\\b`,
  "i"
);

export function maskPiiForClientStorage(input = "") {
  const text = String(input ?? "");
  if (!text) return "";

  let sanitized = text;
  sanitized = sanitized.replace(EMAIL_REGEX, "[EMAIL_REDACTED]");
  sanitized = sanitized.replace(ID_NUMBER_CONTEXT_REGEX, (_, prefix) => `${prefix}[ID_REDACTED]`);
  sanitized = sanitized.replace(CARD_NUMBER_REGEX, "[BANK_ACCOUNT_REDACTED]");

  sanitized = sanitized.replace(
    BANK_ACCOUNT_CONTEXT_REGEX,
    (match, prefix, digits) => {
      const compact = digits.replace(/\D/g, "");
      if (compact.length < 8 || compact.length > 19) return match;
      if (
        /(?:sđt|sdt|số\s*điện\s*thoại|so\s*dien\s*thoai|điện\s*thoại|dien\s*thoai|hotline|phone|tel|zalo)\s*(?:[:#-]|là|la)?\s*$/i.test(
          prefix
        )
      ) {
        return match;
      }
      if (
        DOT_THOUSANDS_MONEY_REGEX.test(digits.trim()) &&
        !EXPLICIT_ACCOUNT_OR_BANK_PREFIX_REGEX.test(prefix)
      ) {
        return match;
      }
      return `${prefix}[BANK_ACCOUNT_REDACTED]`;
    }
  );

  sanitized = sanitized.replace(
    BANK_ACCOUNT_SUFFIX_REGEX,
    (match, digits, suffix) => {
      const compact = digits.replace(/\D/g, "");
      if (compact.length < 8 || compact.length > 19) return match;
      if (DOT_THOUSANDS_MONEY_REGEX.test(digits.trim())) return match;
      return `[BANK_ACCOUNT_REDACTED]${suffix}`;
    }
  );

  sanitized = sanitized.replace(VN_PHONE_REGEX, (match) => {
    const compact = match.replace(/\D/g, "");
    const valid =
      (compact.length === 10 && /^0[35789]/.test(compact)) ||
      (compact.length === 11 && /^84[35789]/.test(compact)) ||
      (compact.length === 11 && /^02/.test(compact)) ||
      (compact.length === 12 && /^842/.test(compact));
    return valid ? "[PHONE_REDACTED]" : match;
  });

  return sanitized;
}

export function formatLatency(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return null;
  if (ms === 0) return "<1ms";
  if (ms < 100) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

export function isWithinLatencySla(ms, slaMs = RESPONSE_SLA_MS) {
  return typeof ms === "number" && Number.isFinite(ms) && ms >= 0 && ms <= slaMs;
}
