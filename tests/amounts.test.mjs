import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amountsForMinute, place, reset, minuteAt } from '../public/assets/amounts.mjs';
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
test('placement once per minute, no auto-add, reset maintains minute lock', () => {
  const minute = 30_000_000;
  const a = place(null, minute, 'alpha');
  assert.equal(a.total, amountsForMinute(minute).alpha);
  assert.deepEqual(place(a, minute, 'alpha'), a);
  const b = place(a, minute + 1, 'alpha');
  assert.equal(b.total, a.total + amountsForMinute(minute + 1).alpha);
  assert.equal(b.count, 2);
  const zero = reset(b);
  assert.equal(zero.total, 0);
  assert.deepEqual(place(zero, minute + 1, 'alpha'), zero);
  assert.equal(place(zero, minute + 2, 'alpha').count, 1);
});
test('minute boundaries align with IST', () => {
  const time = Date.parse('2026-12-23T10:00:00+05:30');
  assert.equal(minuteAt(time - 1) + 1, minuteAt(time));
  assert.equal(minuteAt(time), minuteAt(time + 59999));
});

test('full and half choices count once per page per minute', () => {
  const minute = 30_000_000;
  for (const page of ['alpha', 'beta']) {
    const full = place(null, minute, page, 1);
    const half = place(null, minute, page, 0.5);
    assert.equal(full.total, amountsForMinute(minute)[page]);
    assert.equal(half.total * 2, full.total);
    assert.equal(half.count, 1);
    assert.deepEqual(place(full, minute, page, 0.5), full);
    assert.deepEqual(place(half, minute, page, 1), half);
    assert.deepEqual(place(reset(half), minute, page, 1), reset(half));
    assert.equal(place(half, minute + 1, page, 1).total, half.total + amountsForMinute(minute + 1)[page]);
  }
});
