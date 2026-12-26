import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platforms } from '../public/assets/amounts.mjs';

test('page interactions preserve separate totals, prevent duplicate placement, and respect reset', async () => {
  const saved = new Map();
  let epoch = 1800000005000;
  globalThis.localStorage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value)
  };
  globalThis.window = { addEventListener() {} };
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ now: epoch }) });
  const interval = globalThis.setInterval;
  const timeout = globalThis.setTimeout;
  globalThis.setInterval = () => 0;
  globalThis.setTimeout = () => 0;
  try {
    let mountNumber = 0;
    async function mount(page) {
      const elements = new Map();
      const get = id => {
        if (!elements.has(id)) elements.set(id, {
          textContent: '', style: {}, dataset: {}, disabled: false,
          addEventListener(name, callback) { this[name] = callback; }
        });
        return elements.get(id);
      };
      globalThis.document = { body: { dataset: { page } }, getElementById: get, addEventListener() {} };
      await import('../public/assets/app.mjs?test=' + ++mountNumber);
      await new Promise(resolve => setImmediate(resolve));
      return get;
    }
    saved.set('alpha-beta.v1.alpha', JSON.stringify({ total: 1200, count: 3, lastMinute: -1 }));
    const rupees = text => Number(text.replace(/[^0-9]/g, ''));
    const current = (get, prefix) => Object.fromEntries(platforms.map(p => [p,rupees(get(prefix+'-'+p).textContent)]));
    const tick = () => new Promise(resolve => setImmediate(resolve));
    const zero = { dmwin: 0, daman: 0, raja: 0 };
    let a = await mount('alpha');
    const first = current(a, 'amount');
    assert.deepEqual(current(a, 'total'), zero);
    assert.equal(a('legacy-total').textContent, '₹1,200');
    assert.equal(a('placed').disabled, false);
    a('placed').click();
    await tick();
    assert.deepEqual(current(a,'total'), first);
    assert.equal(a('placed').disabled, true);
    a('placed').click();
    await tick();
    assert.deepEqual(current(a,'total'), first);
    a = await mount('alpha');
    assert.deepEqual(current(a,'total'), first);
    assert.equal(a('placed').disabled, true);
    const b = await mount('beta');
    const beta = current(b,'amount');
    assert.deepEqual(current(b,'total'),zero);
    for (const p of platforms) {
      assert(Math.max(first[p],beta[p])>2*Math.min(first[p],beta[p]));
    }
    b('placed').click();
    await tick();
    assert.deepEqual(current(b,'total'),beta);
    b('reset').click();
    await tick();
    assert.deepEqual(current(b,'total'),zero);
    assert.equal(b('placed').disabled,true);
    a = await mount('alpha');
    assert.deepEqual(current(a,'total'),first);
    epoch += 60000;
    a = await mount('alpha');
    const next = current(a,'amount');
    assert.notDeepEqual(first,next);
    assert.equal(a('placed').disabled,false);
    a('placed').click();
    await tick();
    for (const p of platforms) assert.equal(current(a,'total')[p],first[p]+next[p]);
    a('reset').click();
    await tick();
    assert.deepEqual(current(a,'total'),zero);
    assert.equal(a('legacy-row').hidden,true);
    a = await mount('alpha');
    assert.equal(a('legacy-row').hidden,true);
    assert.equal(a('placed').disabled,true);
  } finally {
    globalThis.setInterval = interval;
    globalThis.setTimeout = timeout;
  }
});
