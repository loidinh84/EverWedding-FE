import { useState } from "react";
import { AlertTriangle, UtensilsCrossed, X } from "lucide-react";
import { useLanguage } from "../../../hooks/useLanguage";
import { getInitials } from "./constants";

const SIDE_DOT_COLORS = {
  groom: "bg-sky-500",
  bride: "bg-rose-500",
  both: "bg-violet-500",
};

/**
 * Thành phần Sơ đồ Bàn tròn tương tác (Interactive Round Table Visual)
 * - Vẽ bàn tròn trung tâm & các ghế ngồi phân bố theo hình học lượng giác
 * - Hỗ trợ kéo thả (Drag & Drop) khách mời từ danh sách hoặc chuyển từ bàn khác
 * - Hiển thị tỷ lệ ghế trống/đã xếp, cảnh báo đầy/vượt sức chứa và thực đơn bàn
 */
export default function RoundTableVisual({
  table,
  isSelected,
  dragPayload,
  onSelectTable,
  onOpenMenu,
  onSeatClick,
  onRemoveAssignment,
  onDropGuest,
  onDragStartSeatedGuest,
  onDragEndGuest,
}) {
  const { t } = useLanguage();
  const [isDragOver, setIsDragOver] = useState(false);

  const capacity = Math.max(1, Number(table.capacity) || 8);
  const seatSlots = table.seatSlots || [];
  const occupiedSeats = Number(table.occupiedSeats ?? seatSlots.filter(Boolean).length);
  const availableSeats = Math.max(0, capacity - occupiedSeats);
  const isOverCapacity = occupiedSeats > capacity;
  const isFull = occupiedSeats >= capacity;
  const fillRatio = Math.min(100, Math.round((occupiedSeats / capacity) * 100));

  // Kiểm tra sức chứa trực quan khi đang kéo khách qua bàn này
  const incomingSeats = dragPayload
    ? dragPayload.sourceTableId === table.id
      ? 0
      : Number(dragPayload.seatCount) || 1
    : 0;
  const wouldExceedCapacity =
    Boolean(dragPayload) &&
    dragPayload.sourceTableId !== table.id &&
    incomingSeats > availableSeats;

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = wouldExceedCapacity ? "none" : "move";
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    let payload = dragPayload;
    if (!payload) {
      try {
        const raw = e.dataTransfer.getData("application/json");
        if (raw) payload = JSON.parse(raw);
      } catch {
        payload = null;
      }
    }
    if (payload?.guestId) {
      onDropGuest?.(table.id, payload);
    }
  };

  const primaryName = table.name.split("·")[0].trim();
  const subName = table.name.includes("·")
    ? table.name.split("·").slice(1).join("·").trim()
    : "";

  const visualSeatCount = Math.min(capacity, 16);

  return (
    <div
      onClick={onSelectTable}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex flex-col items-center justify-center p-5 rounded-3xl transition-all cursor-pointer w-full max-w-[270px] ${
        isDragOver
          ? wouldExceedCapacity
            ? "bg-rose-50/90 ring-2 ring-rose-500 border border-rose-400 shadow-lg scale-[1.01]"
            : "bg-indigo-50/80 ring-2 ring-[#3B52DE] border border-[#3B52DE] shadow-lg scale-[1.01]"
          : isOverCapacity
            ? "bg-rose-50/40 ring-2 ring-rose-500 border border-rose-300 shadow-sm"
            : isSelected
              ? "bg-white ring-2 ring-[#1F1A17] shadow-md border border-stone-300"
              : "bg-white hover:bg-stone-50/50 border border-stone-200 hover:border-stone-400 shadow-2xs"
      }`}
    >
      {/* Badge cảnh báo khi vượt sức chứa hoặc đang kéo thả vượt chỗ */}
      {(isOverCapacity || (isDragOver && wouldExceedCapacity)) && (
        <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
          <AlertTriangle size={11} />
          {isDragOver && wouldExceedCapacity
            ? t(
                `Thiếu chỗ (cần ${incomingSeats}, còn ${availableSeats})`,
                `Not enough seats (need ${incomingSeats}, left ${availableSeats})`
              )
            : t("Vượt sức chứa!", "Over capacity!")}
        </div>
      )}

      {/* Khung chứa bàn tròn và các ghế xung quanh */}
      <div className="relative w-56 h-56 flex items-center justify-center my-2">
        {/* Đĩa bàn tròn ở giữa — Bấm để mở Thực đơn bàn */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectTable();
            onOpenMenu?.();
          }}
          title={t(
            "Bấm vào trung tâm bàn để xem & gán thực đơn",
            "Click center to view & assign table menu"
          )}
          className={`w-28 h-28 rounded-full border-2 flex flex-col items-center justify-center text-center p-2 transition-all cursor-pointer hover:border-[#3B52DE] ${
            isOverCapacity
              ? "border-rose-500 bg-rose-50/70"
              : isSelected
                ? "border-[#1F1A17] bg-stone-50/80 shadow-inner"
                : "border-stone-200 bg-white shadow-2xs"
          }`}
        >
          <span className="text-xs font-bold text-[#1F1A17] line-clamp-1">
            {primaryName}
          </span>
          {subName && (
            <span className="text-[10px] text-stone-500 line-clamp-1">
              {subName}
            </span>
          )}
          <span
            className={`mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full tabular-nums ${
              isOverCapacity
                ? "bg-rose-100 text-rose-700"
                : isFull
                  ? "bg-emerald-50 text-emerald-700"
                  : fillRatio >= 75
                    ? "bg-amber-50 text-amber-700"
                    : "bg-stone-100 text-stone-600"
            }`}
          >
            {occupiedSeats}/{capacity} {t("ghế", "seats")}
          </span>
          <span className="mt-0.5 inline-flex items-center gap-0.5 text-[9px] font-semibold text-[#3B52DE]">
            <UtensilsCrossed size={9} />
            {t("Thực đơn", "Menu")} ▾
          </span>
        </button>

        {/* Các ghế ngồi hình tròn bao quanh bàn tròn */}
        {Array.from({ length: visualSeatCount }).map((_, seatIdx) => {
          const slot = seatSlots[seatIdx];
          const angle = (seatIdx / visualSeatCount) * 2 * Math.PI - Math.PI / 2;
          const leftPercent = 50 + 41 * Math.cos(angle);
          const topPercent = 50 + 41 * Math.sin(angle);
          const sideDot = slot?.sideCode ? SIDE_DOT_COLORS[slot.sideCode] : null;

          return (
            <div
              key={seatIdx}
              draggable={Boolean(slot)}
              onDragStart={(e) => {
                if (!slot) return;
                e.stopPropagation();
                const dragObj = {
                  guestId: slot.guestId,
                  fullName: slot.fullName,
                  seatCount: slot.seatCount,
                  assignmentId: slot.assignmentId,
                  sourceTableId: table.id,
                };
                e.dataTransfer.setData("application/json", JSON.stringify(dragObj));
                e.dataTransfer.effectAllowed = "move";
                onDragStartSeatedGuest?.(dragObj);
              }}
              onDragEnd={() => onDragEndGuest?.()}
              style={{
                left: `${leftPercent}%`,
                top: `${topPercent}%`,
                transform: "translate(-50%, -50%)",
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (slot) {
                  onRemoveAssignment?.(slot);
                } else {
                  onSeatClick?.(table.id, seatIdx);
                }
              }}
              title={
                slot
                  ? t(
                      `Ghế ${seatIdx + 1}: ${slot.fullName}${slot.isCompanion ? " (Đi cùng)" : ""} · ${slot.sideLabel} (Nhấp để gỡ hoặc kéo sang bàn khác)`,
                      `Seat ${seatIdx + 1}: ${slot.fullName}${slot.isCompanion ? " (+1 Guest)" : ""} · ${slot.sideLabel} (Click to unassign or drag to another table)`
                    )
                  : t(
                      `Ghế ${seatIdx + 1}: Trống (Nhấp để xếp khách đầu tiên)`,
                      `Seat ${seatIdx + 1}: Empty (Click to assign next guest)`
                    )
              }
              className={`absolute w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shadow-2xs group ${
                slot
                  ? slot.isCompanion
                    ? "bg-stone-700 text-white hover:bg-rose-600 hover:scale-110 cursor-grab active:cursor-grabbing"
                    : "bg-[#1F1A17] text-white hover:bg-rose-600 hover:scale-110 cursor-grab active:cursor-grabbing"
                  : "border-2 border-dashed border-stone-300 bg-white text-stone-400 hover:border-[#3B52DE] hover:text-[#3B52DE] hover:bg-indigo-50/40 cursor-pointer"
              }`}
            >
              {slot ? (
                <>
                  <span className="group-hover:hidden">
                    {slot.isCompanion ? "+1" : getInitials(slot.fullName)}
                  </span>
                  <X size={12} className="hidden group-hover:block" />
                  {sideDot && (
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white ${sideDot}`}
                    />
                  )}
                </>
              ) : (
                <span>{seatIdx + 1}</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Thông tin chân bàn + thanh tỷ lệ + thực đơn */}
      <div className="w-full text-center mt-1 space-y-1">
        <p className="text-xs font-semibold text-[#1F1A17] truncate">
          {table.name}
        </p>
        <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              isOverCapacity
                ? "bg-rose-600"
                : isFull
                  ? "bg-emerald-600"
                  : fillRatio >= 75
                    ? "bg-amber-500"
                    : "bg-[#1F1A17]"
            }`}
            style={{ width: `${fillRatio}%` }}
          />
        </div>
        <p className="text-[11px] text-stone-500">
          {occupiedSeats === 0
            ? t("Chưa có khách", "No guests seated")
            : isOverCapacity
              ? t(
                  `Vượt ${occupiedSeats - capacity} ghế so với sức chứa`,
                  `Over capacity by ${occupiedSeats - capacity} seats`
                )
              : isFull
                ? t("Đã đủ chỗ (100%)", "Table full (100%)")
                : t(
                    `Còn trống ${availableSeats} chỗ (${fillRatio}%)`,
                    `${availableSeats} seats left (${fillRatio}%)`
                  )}
        </p>
        {table.menuDisplay && (
          <p className="text-[10px] font-medium text-[#3B52DE] truncate px-2">
            🍽 {table.menuDisplay}
          </p>
        )}
      </div>
    </div>
  );
}
