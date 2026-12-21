/**
 * Pure table seating capacity validation & metrics helpers for EverWedding-FE.
 * Guards boundary scenarios: exceeding table capacity, resizing below occupied seats,
 * invalid seat counts, and hall-wide seat shortfall calculations.
 */

export const MIN_TABLE_CAPACITY = 1;
export const MAX_TABLE_CAPACITY = 100;
export const MIN_SEATS_PER_ASSIGNMENT = 1;
export const MAX_SEATS_PER_ASSIGNMENT = 20;

export function getTableAvailableSeats(table) {
  if (!table) return 0;
  if (typeof table.availableSeats === "number") {
    return Math.max(0, table.availableSeats);
  }
  const capacity = Math.max(0, Number(table.capacity) || 0);
  const occupied = Math.max(0, Number(table.occupiedSeats) || 0);
  return Math.max(0, capacity - occupied);
}

/**
 * Validates assigning or moving a guest (needing `requestedSeats`) onto `targetTable`.
 */
export function validateSeatAssignmentCapacity(
  targetTable,
  requestedSeats,
  { sourceTableId = null } = {}
) {
  if (!targetTable) {
    return {
      ok: false,
      reason: "missing_table",
      neededSeats: 0,
      availableSeats: 0,
    };
  }

  const seats = Number(requestedSeats);
  if (
    !Number.isInteger(seats) ||
    seats < MIN_SEATS_PER_ASSIGNMENT ||
    seats > MAX_SEATS_PER_ASSIGNMENT
  ) {
    return {
      ok: false,
      reason: "invalid_seat_count",
      neededSeats: seats,
      availableSeats: getTableAvailableSeats(targetTable),
    };
  }

  if (sourceTableId && sourceTableId === targetTable.id) {
    return {
      ok: true,
      reason: "same_table",
      neededSeats: seats,
      availableSeats: getTableAvailableSeats(targetTable),
    };
  }

  const availableSeats = getTableAvailableSeats(targetTable);
  if (seats > availableSeats) {
    return {
      ok: false,
      reason: "exceeds_capacity",
      neededSeats: seats,
      availableSeats,
      shortfall: seats - availableSeats,
    };
  }

  return {
    ok: true,
    reason: null,
    neededSeats: seats,
    availableSeats,
    remainingAfterAssign: availableSeats - seats,
  };
}

/**
 * Validates changing an existing seated guest's seat_count on the same table.
 */
export function validateSeatCountUpdate(
  table,
  currentSeatCount,
  nextSeatCount
) {
  const next = Number(nextSeatCount);
  const current = Math.max(1, Number(currentSeatCount) || 1);

  if (
    !Number.isInteger(next) ||
    next < MIN_SEATS_PER_ASSIGNMENT ||
    next > MAX_SEATS_PER_ASSIGNMENT
  ) {
    return {
      ok: false,
      reason: "invalid_seat_count",
      availableSeats: getTableAvailableSeats(table),
    };
  }

  const availableSeats = getTableAvailableSeats(table);
  const delta = next - current;

  if (delta > availableSeats) {
    return {
      ok: false,
      reason: "exceeds_capacity",
      delta,
      availableSeats,
      shortfall: delta - availableSeats,
    };
  }

  return {
    ok: true,
    reason: null,
    delta,
    availableSeats,
    remainingAfterUpdate: availableSeats - delta,
  };
}

/**
 * Validates resizing a table's capacity against its currently occupied seats.
 */
export function validateTableCapacityResize(table, nextCapacity) {
  const next = Number(nextCapacity);
  const occupied = Math.max(0, Number(table?.occupiedSeats) || 0);

  if (
    !Number.isInteger(next) ||
    next < MIN_TABLE_CAPACITY ||
    next > MAX_TABLE_CAPACITY
  ) {
    return {
      ok: false,
      reason: "invalid_capacity",
      occupiedSeats: occupied,
    };
  }

  if (next < occupied) {
    return {
      ok: false,
      reason: "below_occupied",
      occupiedSeats: occupied,
      requestedCapacity: next,
      shortfall: occupied - next,
    };
  }

  return {
    ok: true,
    reason: null,
    occupiedSeats: occupied,
    requestedCapacity: next,
  };
}

/**
 * Computes hall-wide seating metrics & capacity shortfall.
 */
export function calculateSeatingMetrics(
  tables = [],
  unassignedGuests = [],
  summary = null
) {
  const safeTables = Array.isArray(tables) ? tables : [];
  const safeUnassigned = Array.isArray(unassignedGuests)
    ? unassignedGuests
    : [];

  const totalSeats =
    summary?.totalCapacity ??
    safeTables.reduce((sum, tb) => sum + (Number(tb.capacity) || 0), 0);
  const totalSeatedSeats =
    summary?.assignedSeats ??
    safeTables.reduce((sum, tb) => sum + (Number(tb.occupiedSeats) || 0), 0);
  const totalAvailableSeats = Math.max(0, totalSeats - totalSeatedSeats);

  const activeUnassigned = safeUnassigned.filter(
    (g) => g.rsvpCode !== "declined"
  );
  const unassignedSeatDemand = activeUnassigned.reduce(
    (sum, g) => sum + Math.max(1, Number(g.seatCount) || 1),
    0
  );
  const seatPercentage =
    totalSeats > 0
      ? Math.min(100, Math.round((totalSeatedSeats / totalSeats) * 100))
      : 0;
  const seatShortfall = Math.max(0, unassignedSeatDemand - totalAvailableSeats);

  return {
    totalSeats,
    totalSeatedSeats,
    totalAvailableSeats,
    activeUnassignedCount: activeUnassigned.length,
    unassignedSeatDemand,
    seatPercentage,
    seatShortfall,
  };
}
