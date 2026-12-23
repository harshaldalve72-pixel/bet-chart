// The same UTC minute produces the same pair on every device.
// Kolkata time has a whole-minute UTC offset, so minute boundaries coincide.
function hash32(n) {
  n = n >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function randomInt(seed, min, max, salt) {
  return min + Math.floor((hash32(seed ^ salt) / 4294967296) * (max - min + 1));
}
function withParity(seed, min, max, salt, parity) {
  const first = min + ((parity - min % 2 + 2) % 2);
  return first + 2 * randomInt(seed, 0, Math.floor((max - first) / 2), salt);
}
export function amountsForMinute(minute) {
  if (!Number.isSafeInteger(minute) || minute < 0) throw new RangeError('Invalid minute');
  const parity = minute % 2;
  // Generate in units of ten to guarantee round amounts and strict >2x.
  const lowUnits = withParity(minute, 20, 49, 0x91a2b3c4, parity);
  const highUnits = withParity(minute, lowUnits * 2 + 1, 100, 0x45f63c21, parity);
  const low = lowUnits * 10;
  const high = highUnits * 10;
  // Randomize the order of every two-minute block. Exactly one high per page
  // in each block; neither side can be favored over time.
  const alphaHigh = ((hash32(Math.floor(minute / 2) ^ 0x3bc8fa9d) & 1) === parity);
  return alphaHigh ? { alpha: high, beta: low } : { alpha: low, beta: high };
}

export const minuteAt = epochMs => Math.floor(epochMs / 60000);
export function normalizeState(value) {
  const v = value || {};
  return {
    total: Number.isSafeInteger(v.total) && v.total >= 0 ? v.total : 0,
    count: Number.isSafeInteger(v.count) && v.count >= 0 ? v.count : 0,
    lastMinute: Number.isSafeInteger(v.lastMinute) ? v.lastMinute : -1
  };
}
export function place(state, minute, page, portion = 1) {
  if (portion !== 1 && portion !== 0.5) throw new RangeError("Invalid portion");
  const current = normalizeState(state);
  if (current.lastMinute >= minute) return current;
  return {
    total: current.total + amountsForMinute(minute)[page] * portion,
    count: current.count + 1,
    lastMinute: minute
  };
}
export function reset(state) {
  // Reset clears totals, not the per-minute placement lock.
  return { total: 0, count: 0, lastMinute: normalizeState(state).lastMinute };
}
