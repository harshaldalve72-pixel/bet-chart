import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountsForMinute, platforms, platformAmounts, mainPlatform, normalizeState, place, reset, minuteAt } from '../public/assets/amounts.mjs';
test('100,000 minute pairs stay in range, are deterministic, strictly exceed 2x and change every minute', () => {
  let previous = null;
  let highAlpha = 0;
  let highBeta = 0;
  for(let minute = 30_000_000; minute < 30_100_000; minute++) {
    const pair = amountsForMinute(minute);
    const { alpha, beta } = pair;
    assert(alpha >= 200 && alpha <= 1000 && beta >= 200 && beta <= 1000);
    assert.equal(alpha % 10, 0);
    assert.equal(beta % 10, 0);
    assert(Math.max(alpha,beta) > 2 * Math.min(alpha,beta));
    assert.deepEqual(pair, amountsForMinute(minute));
    if (previous) { assert.notEqual(alpha, previous.alpha); assert.notEqual(beta, previous.beta); }
    if (alpha > beta) highAlpha++; else highBeta++;
    previous = pair;
  }
  assert.equal(highAlpha, highBeta);
});

test('all three platform values, >2x on corresponding pages, 5/6-minute exceptions and fair rotation', () => {
  let lastEvent = null;
  let previousPlatform = null;
  let repeats = 0;
  const intervals = new Set();
  const events = { dmwin: 0, raja: 0 };
  for (let minute=30_000_000; minute<30_100_000; minute++) {
    const main = mainPlatform(minute);
    const pair = amountsForMinute(minute);
    const a = platformAmounts(minute, 'alpha');
    const b = platformAmounts(minute, 'beta');
    for (const p of platforms) {
      assert.equal(a[p], p === main ? pair.alpha : pair.alpha/2);
      assert.equal(b[p], p === main ? pair.beta : pair.beta/2);
      assert(Math.max(a[p], b[p]) > 2*Math.min(a[p], b[p]));
    }
    if (main !== 'daman') {
      assert.equal(mainPlatform(minute+1), 'daman');
      if (lastEvent !== null) {
        const gap = minute - lastEvent;
        assert([5, 6].includes(gap));
        intervals.add(gap);
      }
      repeats = main === previousPlatform ? repeats + 1 : 1;
      assert(repeats <= 2);
      previousPlatform = main;
      lastEvent = minute;
      events[main]++;
    }
  }
  assert.equal(intervals.size, 2);
  assert(Math.abs(events.dmwin-events.raja)<=1);
});
test('placement adds all three exactly once, retains older totals separately and reset keeps lock', () => {
  const minute = 30_000_000;
  const a = place(null, minute, 'alpha');
  assert.deepEqual(a.totals, platformAmounts(minute, 'alpha'));
  assert.deepEqual(place(a, minute, 'alpha'), a);
  const b = place(a, minute+1, 'alpha');
  for (const p of platforms) assert.equal(b.totals[p], a.totals[p]+platformAmounts(minute+1,'alpha')[p]);
  assert.equal(b.count, 2);
  const zero = reset(b);
  assert.deepEqual(zero.totals, { dmwin: 0, daman: 0, raja: 0 });
  assert.deepEqual(place(zero, minute+1,'alpha'), zero);
  assert.equal(place(zero, minute+2,'alpha').count, 1);
  const legacy = normalizeState({total: 1250, count: 4, lastMinute: minute});
  assert.equal(legacy.legacyTotal,1250);
  assert.equal(legacy.count,0);
  assert.equal(place(legacy,minute+1,'alpha').legacyTotal,1250);
  assert.equal(reset(legacy).legacyTotal,0);
});
test('minute boundaries align with IST', () => {
  const time = Date.parse('2026-12-23T10:00:00+05:30');
  assert.equal(minuteAt(time - 1) + 1, minuteAt(time));
  assert.equal(minuteAt(time), minuteAt(time + 59999));
});
