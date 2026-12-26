import { platforms, platformAmounts, mainPlatform, minuteAt, normalizeState, place, reset } from './amounts.mjs?v=4';
const page = document.body.dataset.page;
const key = 'alpha-beta.v2.' + page;
const legacyKey = 'alpha-beta.v1.' + page;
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
    return normalizeState(JSON.parse(localStorage.getItem(key) ?? localStorage.getItem(legacyKey) ?? 'null'));
  } catch { storageOK = false; return memory; }
}
function save(value) {
  memory = value;
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { storageOK = false; }
}
memory = read();
try { if (localStorage.getItem(key) === null) save(memory); } catch { storageOK = false; }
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
    const amounts = platformAmounts(minute, page);
    const main = mainPlatform(minute);
    for (const platform of platforms) {
      $('amount-' + platform).textContent = money(amounts[platform]);
      $('share-' + platform).textContent = platform === main ? 'Main · 100%' : '50%';
      $('row-' + platform).dataset.main = String(platform === main);
    }
    $('notice').textContent = '';
  }
  $('countdown').textContent = '00:' + String(remaining).padStart(2, '0');
  $('progress').style.transform = 'scaleX(' + ((time % 60000) / 60000) + ')';
  for (const platform of platforms) $('total-' + platform).textContent = money(state.totals[platform]);
  $('legacy-row').hidden = state.legacyTotal === 0;
  $('legacy-total').textContent = money(state.legacyTotal);
  $('count').textContent = state.count.toLocaleString('en-IN');
  const locked = state.lastMinute >= minute;
  const placementDisabled = !clockReady || locked || busy;
  $('placed').disabled = placementDisabled;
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
function placeSelected() {
  const displayed = shownMinute;
  void transaction(() => {
    const minute = minuteAt(now());
    if (!clockReady || minute !== displayed) { notify('Amount changed. Please check and place again.'); return; }
    const state = read();
    if (state.lastMinute >= minute) return;
    const next = place(state, minute, page);
    save(next);
    notify('All three amounts added to their totals.');
  });
}
$('placed').addEventListener('click', placeSelected);
$('reset').addEventListener('click', () => {
  void transaction(() => {
    save(reset(read()));
    notify('All totals reset to ₹0.');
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
