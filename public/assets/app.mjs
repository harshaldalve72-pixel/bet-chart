import { amountsForMinute, minuteAt, normalizeState, place, reset } from './amounts.mjs?v=3';
const page = document.body.dataset.page;
const key = 'alpha-beta.v1.' + page;
const $ = id => document.getElementById(id);
const money = n => '₹' + n.toLocaleString('en-IN');
const clockFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit',
  hour12: true
});
const dateFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short'
});
let memory = normalizeState(null);
let storageOK = true;
function read() {
  try {
    return normalizeState(JSON.parse(localStorage.getItem(key) || 'null'));
  } catch { storageOK = false; return memory; }
}
function save(value) {
  memory = value;
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { storageOK = false; }
}
memory = read();
let anchor = null;
let clockReady = false;
let syncing = false;
let shownMinute = null;
let busy = false;
let noticeTimer;
const now = () => anchor ? anchor.epoch + performance.now() - anchor.perf : Date.now();
function notify(message) {
  $('notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 3500);
}
async function syncClock() {
  if (syncing) return;
  syncing = true;
  const start = performance.now();
  try {
    const response = await fetch('/api/time', { cache: 'no-store', signal: AbortSignal.timeout(3500) });
    if (!response.ok) throw new Error('Clock unavailable');
    const { now: epoch } = await response.json();
    const end = performance.now();
    if (!Number.isFinite(epoch) || epoch < 0) throw new Error('Invalid clock');
    anchor = { epoch: epoch + (end - start) / 2, perf: end };
    $('sync-label').textContent = 'Server time synced';
    $('sync-indicator').dataset.status = 'synced';
  } catch {
    $('sync-label').textContent = anchor ? 'Last synced clock' : 'Using device clock';
    $('sync-indicator').dataset.status = 'fallback';
  } finally {
    clockReady = true;
    syncing = false;
    render();
  }
}
function render() {
  const time = now();
  const minute = minuteAt(time);
  const remaining = 60 - Math.floor((time % 60000) / 1000);
  const state = read();
  $('clock').textContent = clockFormat.format(time).toUpperCase();
  $('date').textContent = dateFormat.format(time);
  if (shownMinute !== minute) {
    shownMinute = minute;
    const amount = amountsForMinute(minute)[page];
    $('amount').textContent = money(amount);
    $('half-amount').textContent = money(amount / 2);
    $('notice').textContent = '';
  }
  $('countdown').textContent = '00:' + String(remaining).padStart(2, '0');
  $('progress').style.transform = 'scaleX(' + ((time % 60000) / 60000) + ')';
  $('total').textContent = money(state.total);
  $('count').textContent = state.count.toLocaleString('en-IN');
  const locked = state.lastMinute >= minute;
  const placementDisabled = !clockReady || locked || busy;
  $('placed').disabled = placementDisabled;
  $('placed-half').disabled = placementDisabled;
  $('placement-status').textContent = !clockReady ? 'Synchronizing clock…' : locked ? 'Already placed this minute' : 'One placement available this minute';
  $('reset').disabled = busy;
  $('storage-note').hidden = storageOK;
}
async function transaction(fn) {
  if (busy) return;
  busy = true;
  render();
  try {
    if (navigator.locks?.request) await navigator.locks.request(key, fn);
    else fn();
  } finally {
    busy = false;
    render();
  }
}
function placeSelected(portion) {
  const displayed = shownMinute;
  void transaction(() => {
    const minute = minuteAt(now());
    if (!clockReady || minute !== displayed) { notify('Amount changed. Please check and place again.'); return; }
    const state = read();
    if (state.lastMinute >= minute) return;
    const next = place(state, minute, page, portion);
    save(next);
    notify(money(next.total - state.total) + ' added to Total Bet.');
  });
}
$('placed').addEventListener('click', () => placeSelected(1));
$('placed-half').addEventListener('click', () => placeSelected(0.5));
$('reset').addEventListener('click', () => {
  void transaction(() => {
    save(reset(read()));
    notify('Total Bet reset to ₹0.');
  });
});
window.addEventListener('storage', event => { if (event.key === key || event.key === null) render(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { render(); void syncClock(); }
});
window.addEventListener('online', syncClock);
window.addEventListener('pageshow', render);
setInterval(render, 200);
setInterval(() => { if (!document.hidden) void syncClock(); }, 300000);
render();
void syncClock();
