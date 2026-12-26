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


export const platforms = ['dmwin', 'daman', 'raja'];
// Each 11-minute block has two one-minute exceptions, separated by 5 or 6
// minutes. The order of DM Win and Raja is pseudo-random within each block,
// so neither can appear more than twice consecutively at exception times.
export function mainPlatform(minute) {
  const block = Math.floor(minute / 11);
  const offset = minute % 11;
  const middle = 5 + (hash32(block ^ 0x830b12a1) & 1);
  if (offset !== 0 && offset !== middle) return 'daman';
  const firstIsRaja = (hash32(block ^ 0x7241ab09) & 1) === 1;
  return (offset === 0 ? firstIsRaja : !firstIsRaja) ? 'raja' : 'dmwin';
}

export function platformAmounts(minute, page) {
  const amount = amountsForMinute(minute)[page];
  if (!Number.isFinite(amount)) throw new RangeError('Invalid page');
  const main = mainPlatform(minute);
  return Object.fromEntries(platforms.map(p => [p, p === main ? amount : amount / 2]));
}
export const minuteAt = epochMs => Math.floor(epochMs / 60000);
const nonnegative = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
export function normalizeState(value) {
  const v = value || {};
  const totals = Object.fromEntries(platforms.map(p => [p, nonnegative(v.totals?.[p])]));
  return {
    totals,
    // Old single totals cannot be apportioned accurately. Preserve separately.
    legacyTotal: nonnegative(v.totals ? v.legacyTotal : v.total),
    count: v.totals ? nonnegative(v.count) : 0,
    lastMinute: Number.isSafeInteger(v.lastMinute) ? v.lastMinute : -1
  };
}
export function place(state, minute, page) {
  const current = normalizeState(state);
  if (current.lastMinute >= minute) return current;
  const amounts = platformAmounts(minute, page);
  return {
    totals: Object.fromEntries(platforms.map(p => [p, current.totals[p] + amounts[p]])),
    legacyTotal: current.legacyTotal,
    count: current.count + 1,
    lastMinute: minute
  };
}
export function reset(state) {
  return { ...normalizeState(null), lastMinute: normalizeState(state).lastMinute };
}
