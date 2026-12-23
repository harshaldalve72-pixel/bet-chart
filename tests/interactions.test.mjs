import { test } from 'node:test';
import assert from 'node:assert/strict';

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
    let a = await mount('alpha');
    const initial = a('amount').textContent;
    const rupees = text => Number(text.replace(/[^0-9]/g, ''));
    assert.equal(rupees(a('half-amount').textContent) * 2, rupees(initial));
    assert.equal(a('placed').disabled, false);
    assert.equal(a('placed-half').disabled, false);
    a('placed').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(a('total').textContent, initial);
    assert.equal(a('placed').disabled, true);
    assert.equal(a('placed-half').disabled, true);
    a('placed-half').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(a('total').textContent, initial);
    a = await mount('alpha');
    assert.equal(a('total').textContent, initial);
    assert.equal(a('placed').disabled, true);
    assert.equal(a('placed-half').disabled, true);
    const b = await mount('beta');
    assert.equal(b('total').textContent, '₹0');
    assert.equal(rupees(b('half-amount').textContent) * 2, rupees(b('amount').textContent));
    b('placed-half').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(b('total').textContent, b('half-amount').textContent);
    assert.equal(b('placed').disabled, true);
    assert.equal(b('placed-half').disabled, true);
    b('placed').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(b('total').textContent, b('half-amount').textContent);
    b('reset').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(b('total').textContent, '₹0');
    assert.equal(b('placed').disabled, true);
    assert.equal(b('placed-half').disabled, true);
    a = await mount('alpha');
    assert.equal(a('total').textContent, initial);
    epoch += 60000;
    a = await mount('alpha');
    assert.notEqual(a('amount').textContent, initial);
    assert.equal(rupees(a('half-amount').textContent) * 2, rupees(a('amount').textContent));
    assert.equal(a('placed').disabled, false);
    assert.equal(a('placed-half').disabled, false);
    a('placed-half').click();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(rupees(a('total').textContent), rupees(initial) + rupees(a('half-amount').textContent));
  } finally {
    globalThis.setInterval = interval;
    globalThis.setTimeout = timeout;
  }
});
