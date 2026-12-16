import { memo } from "react";
import {
  Calendar,
  Check,
  CheckSquare,
  Clock,
  Info,
  Leaf,
  MapPin,
  ShieldCheck,
  Square,
  Users,
} from "lucide-react";

const PII_TAG_PATTERN =
  /(\[(?:PHONE|EMAIL|BANK_ACCOUNT|ID)_REDACTED\])/g;

const INLINE_TOKEN_PATTERN =
  /(\*\*[^*]+?\*\*|`[^`]+?`|\*[^*\n]+?\*|\[(?:PHONE|EMAIL|BANK_ACCOUNT|ID)_REDACTED\])/g;

function renderInline(text, keyPrefix = "") {
  if (!text) return null;

  const parts = String(text).split(INLINE_TOKEN_PATTERN);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (PII_TAG_PATTERN.test(part)) {
      PII_TAG_PATTERN.lastIndex = 0;
      return (
        <span
          key={key}
          className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 align-baseline"
          title="Thông tin cá nhân đã được tự động ẩn để bảo vệ quyền riêng tư"
        >
          <ShieldCheck className="h-3 w-3 shrink-0" />
          {part.slice(1, -1).replace("_REDACTED", " đã ẩn")}
        </span>
      );
    }

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[#1F1A17]">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded-md border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-[#1F1A17]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic text-stone-600">
          {part.slice(1, -1)}
        </em>
      );
    }

    return part;
  });
}

function MarkdownContent({ content }) {
  if (!content) return null;

  const lines = String(content).replace(/\r\n/g, "\n").split("\n");
  const elements = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("```guests") || trimmed.startsWith("```guest")) {
      i += 1;
      let headerTitle = "Danh sách khách mời";
      const guestItems = [];

      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        const cur = lines[i].trim();
        if (cur) {
          if (
            !cur.startsWith("-") &&
            !cur.startsWith("*") &&
            guestItems.length === 0
          ) {
            headerTitle = cur.replace(/^[#*[\]()]+\s*/, "").replace(/[#*[\]()]+$/, "");
          } else {
            const raw = cur.replace(/^[-*•]\s*/, "");
            const parts = raw.split(/\s*\|\s*/);
            const name = parts[0]?.trim() || "";
            const role = parts[1]?.trim() || "Khách mời";
            const diet =
              parts[2]?.trim() ||
              (raw.toLowerCase().includes("chay") ? "Ăn chay" : null);
            const initial = name.charAt(0).toUpperCase() || "K";
            if (name) {
              guestItems.push({ name, role, diet, initial });
            }
          }
        }
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) i += 1;

      elements.push(
        <div
          key={`guests-${elements.length}`}
          className="my-2.5 space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-3.5"
        >
          <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="h-4 w-4 shrink-0 text-[#8C6B53]" />
              <span className="truncate text-xs font-semibold text-[#1F1A17]">
                {headerTitle}
              </span>
            </div>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/70">
              {guestItems.length} khách
            </span>
          </div>
          <div className="space-y-1.5">
            {guestItems.map((g, gIdx) => (
              <div
                key={gIdx}
                className="flex items-center justify-between rounded-xl border border-stone-200/60 bg-white px-2.5 py-1.5 text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-200 text-[10px] font-bold text-stone-700">
                    {g.initial}
                  </span>
                  <span className="truncate font-medium text-[#1F1A17]">
                    {g.name}
                  </span>
                  <span className="text-[11px] text-stone-400">{g.role}</span>
                </div>
                {g.diet && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                    <Leaf className="h-3 w-3" />
                    {g.diet}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      );
      continue;
    }

    if (trimmed.startsWith("```rsvp")) {
      i += 1;
      let confirmed = 0;
      let total = 0;
      let attending = 0;
      let busy = 0;
      let noReply = 0;

      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        const cur = lines[i].trim();
        const ratioMatch = cur.match(/(\d+)\s*\/\s*(\d+)/);
        if (ratioMatch) {
          confirmed = Number.parseInt(ratioMatch[1], 10);
          total = Number.parseInt(ratioMatch[2], 10);
        }
        const attendMatch = cur.match(/tham\s*dự\s*[:=]?\s*(\d+)/i);
        if (attendMatch) attending = Number.parseInt(attendMatch[1], 10);

        const busyMatch = cur.match(/(?:bận|từ\s*chối)\s*[:=]?\s*(\d+)/i);
        if (busyMatch) busy = Number.parseInt(busyMatch[1], 10);

        const noReplyMatch = cur.match(/chưa\s*(?:phản\s*hồi)?\s*[:=]?\s*(\d+)/i);
        if (noReplyMatch) noReply = Number.parseInt(noReplyMatch[1], 10);

        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) i += 1;

      const safeTotal = total || attending + busy + noReply || 1;
      const percent = Math.round((confirmed / safeTotal) * 100);
      const attendPct = Math.round((attending / safeTotal) * 100);
      const busyPct = Math.round((busy / safeTotal) * 100);
      const noReplyPct = Math.max(0, 100 - attendPct - busyPct);

      elements.push(
        <div
          key={`rsvp-${elements.length}`}
          className="my-2.5 space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-3.5"
        >
          <div className="flex items-baseline justify-between">
            <div>
              <span className="font-serif text-2xl font-semibold text-[#1F1A17]">
                {confirmed}
              </span>
              <span className="ml-1 text-xs text-stone-500">
                / {total || safeTotal} khách
              </span>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              {percent}% phản hồi
            </span>
          </div>
          <div className="flex h-2 w-full overflow-hidden rounded-full bg-stone-200">
            <div style={{ width: `${attendPct}%` }} className="h-full bg-emerald-500" />
            <div style={{ width: `${busyPct}%` }} className="h-full bg-amber-400" />
            <div style={{ width: `${noReplyPct}%` }} className="h-full bg-stone-300" />
          </div>
          <div className="grid grid-cols-3 gap-2 text-[11px] text-stone-600">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {attending} Tham dự
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {busy} Bận
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-stone-300" />
              {noReply} Chờ
            </span>
          </div>
        </div>
      );
      continue;
    }

    const isScheduleBlock = trimmed.startsWith("```schedule");
    const isTimeLine = /^[-*•]?\s*(\d{1,2}:\d{2})\s*[-:–]\s*(.+)$/.test(trimmed);

    if (isScheduleBlock || isTimeLine) {
      const startIndex = i;
      if (isScheduleBlock) i += 1;

      const scheduleItems = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (isScheduleBlock && cur.startsWith("```")) {
          i += 1;
          break;
        }
        const m = cur.match(/^[-*•]?\s*(\d{1,2}:\d{2})\s*[-:–]\s*(.+)$/);
        if (m) {
          const time = m[1];
          const rawDetails = m[2].trim();
          const locSplit = rawDetails.split(/\s*[-–|@]\s*|\s+tại\s+/i);
          const title = locSplit[0]?.trim() || rawDetails;
          const location =
            locSplit.length > 1 ? locSplit.slice(1).join(" · ").trim() : "";
          scheduleItems.push({ time, title, location });
          i += 1;
        } else if (
          cur === "" &&
          i + 1 < lines.length &&
          /^[-*•]?\s*(\d{1,2}:\d{2})\s*[-:–]\s*/.test(lines[i + 1].trim())
        ) {
          i += 1;
        } else {
          if (!isScheduleBlock) break;
          i += 1;
        }
      }

      if (scheduleItems.length >= (isScheduleBlock ? 1 : 2)) {
        elements.push(
          <div
            key={`schedule-${elements.length}`}
            className="my-2.5 space-y-2.5 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-3.5"
          >
            <div className="flex items-center justify-between border-b border-stone-200/80 pb-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#8C6B53]" />
                <span className="text-xs font-semibold text-[#1F1A17]">
                  Lịch trình sự kiện
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <Check className="h-3 w-3" />
                {scheduleItems.length} mốc giờ
              </span>
            </div>
            <div className="space-y-1.5">
              {scheduleItems.map((item, idx) => (
                <div key={idx} className="flex items-stretch gap-2.5">
                  <div className="flex w-3 shrink-0 flex-col items-center pt-2">
                    <span className="h-2 w-2 rounded-full bg-[#8C6B53]" />
                    {idx < scheduleItems.length - 1 && (
                      <span className="my-1 w-0.5 flex-1 rounded-full bg-stone-200" />
                    )}
                  </div>
                  <div className="flex flex-1 items-start gap-2 rounded-xl border border-stone-200/70 bg-white px-2.5 py-2 text-xs">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#1F1A17]">
                      <Clock className="h-3 w-3 text-[#8C6B53]" />
                      {item.time}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#1F1A17]">
                        {renderInline(item.title, `sch-${idx}`)}
                      </p>
                      {item.location && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-stone-500">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
        continue;
      }

      i = startIndex;
    }

    if (trimmed.startsWith("```")) {
      i += 1;
      const codeLines = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith("```")) i += 1;

      elements.push(
        <pre
          key={`code-${elements.length}`}
          className="my-2.5 overflow-x-auto rounded-xl border border-stone-200 bg-stone-900 p-3 font-mono text-[11px] leading-relaxed text-stone-100"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      const tableLines = [];
      while (
        i < lines.length &&
        lines[i].trim().startsWith("|") &&
        lines[i].trim().endsWith("|")
      ) {
        tableLines.push(lines[i].trim());
        i += 1;
      }

      if (tableLines.length >= 2) {
        const headerCells = tableLines[0]
          .slice(1, -1)
          .split("|")
          .map((c) => c.trim());
        const isSeparatorRow = /^[:\-\s|]+$/.test(tableLines[1]);
        const rows = tableLines.slice(isSeparatorRow ? 2 : 1).map((rowLine) =>
          rowLine
            .slice(1, -1)
            .split("|")
            .map((c) => c.trim())
        );

        elements.push(
          <div
            key={`table-${elements.length}`}
            className="my-2.5 overflow-x-auto rounded-xl border border-stone-200 bg-white"
          >
            <table className="min-w-full divide-y divide-stone-200 text-left text-xs">
              <thead className="bg-[#FAF8F5]">
                <tr>
                  {headerCells.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="whitespace-nowrap px-3 py-2 font-semibold text-[#1F1A17]"
                    >
                      {renderInline(h, `th-${elements.length}-${hIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 bg-white">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 1 ? "bg-stone-50/50" : "bg-white"}
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 align-top text-[#2A2421]"
                      >
                        {renderInline(
                          cell,
                          `td-${elements.length}-${rIdx}-${cIdx}`
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      elements.push(
        <p
          key={`p-pipe-${elements.length}`}
          className="my-1 text-[13px] leading-relaxed text-[#2A2421]"
        >
          {renderInline(tableLines[0], `p-pipe-${elements.length}`)}
        </p>
      );
      continue;
    }

    if (/^[-*]\s*\[[ xX]\]\s+/.test(trimmed)) {
      const checkItems = [];
      while (i < lines.length && /^[-*]\s*\[[ xX]\]\s+/.test(lines[i].trim())) {
        const cur = lines[i].trim();
        const checked = /^[-*]\s*\[[xX]\]\s+/.test(cur);
        const text = cur.replace(/^[-*]\s*\[[ xX]\]\s+/, "");
        checkItems.push({ checked, text });
        i += 1;
      }

      elements.push(
        <div key={`checklist-${elements.length}`} className="my-2 space-y-1.5">
          {checkItems.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-2.5 py-2"
            >
              {item.checked ? (
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
              )}
              <span
                className={`text-xs leading-relaxed ${
                  item.checked
                    ? "text-stone-400 line-through"
                    : "text-[#1F1A17]"
                }`}
              >
                {renderInline(item.text, `chk-${elements.length}-${idx}`)}
              </span>
            </div>
          ))}
        </div>
      );
      continue;
    }

    if (trimmed.startsWith("# ")) {
      elements.push(
        <h2
          key={`h1-${i}`}
          className="mt-2.5 mb-1.5 border-b border-stone-200 pb-1 text-sm font-bold text-[#1F1A17]"
        >
          {renderInline(trimmed.slice(2), `h1-${i}`)}
        </h2>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("## ")) {
      elements.push(
        <h3
          key={`h2-${i}`}
          className="mt-2.5 mb-1 flex items-center gap-1.5 text-[13px] font-bold text-[#1F1A17]"
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#8C6B53]" />
          <span>{renderInline(trimmed.slice(3), `h2-${i}`)}</span>
        </h3>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith("### ") || trimmed.startsWith("#### ")) {
      const headingText = trimmed.replace(/^#{3,4}\s+/, "");
      elements.push(
        <h4
          key={`h3-${i}`}
          className="mt-2 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[#7A614D]"
        >
          {renderInline(headingText, `h3-${i}`)}
        </h4>
      );
      i += 1;
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const orderedItems = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        orderedItems.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      elements.push(
        <ol
          key={`ol-${elements.length}`}
          className="my-1.5 list-decimal space-y-1 pl-5 text-[13px] leading-relaxed text-[#2A2421]"
        >
          {orderedItems.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `ol-${elements.length}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const listItems = [];
      while (
        i < lines.length &&
        /^[-*+]\s+/.test(lines[i].trim()) &&
        !/^[-*]\s*\[[ xX]\]\s+/.test(lines[i].trim())
      ) {
        listItems.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      elements.push(
        <ul
          key={`ul-${elements.length}`}
          className="my-1.5 list-disc space-y-1 pl-5 text-[13px] leading-relaxed text-[#2A2421]"
        >
          {listItems.map((item, idx) => (
            <li key={idx}>
              {renderInline(item, `ul-${elements.length}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (trimmed.startsWith("> ")) {
      elements.push(
        <div
          key={`quote-${i}`}
          className="my-2 flex items-start gap-2 rounded-r-xl border-l-2 border-[#8C6B53] bg-[#FAF8F5] px-3 py-2 text-xs text-stone-700"
        >
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6B53]" />
          <div className="flex-1 leading-relaxed">
            {renderInline(trimmed.slice(2), `quote-${i}`)}
          </div>
        </div>
      );
      i += 1;
      continue;
    }

    if (trimmed === "---" || trimmed === "***") {
      elements.push(
        <hr key={`hr-${i}`} className="my-2.5 border-t border-stone-200" />
      );
      i += 1;
      continue;
    }

    if (trimmed.length > 0) {
      elements.push(
        <p
          key={`p-${i}`}
          className="my-1 text-[13px] leading-relaxed text-[#2A2421]"
        >
          {renderInline(line, `p-${i}`)}
        </p>
      );
    } else {
      elements.push(<div key={`sp-${i}`} className="h-1.5" />);
    }

    i += 1;
  }

  return <div className="space-y-0.5 break-words">{elements}</div>;
}

export default memo(MarkdownContent);

