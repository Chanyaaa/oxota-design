/** Picking up a new build, with a fake document, window, worker and sessionStorage. */
import assert from 'node:assert/strict';
import { isStale, subscribeStale, watchUpdates } from './pwa.ts';

const OUTDATED_KEY = 'app.outdatedReload';
// What the app says is still unsaved: the reload waits while it is true
let held = false;
const options = { isHeld: () => held, outdatedKey: OUTDATED_KEY };

let reloads = 0;
let updates = 0;
const doc = Object.assign(new EventTarget(), {
  hidden: false,
  activeElement: null as { matches: () => boolean } | null,
});
const sw = Object.assign(new EventTarget(), {
  controller: null as object | null,
  getRegistration: async () => ({ update: async () => void updates++ }),
});
const intervals: Array<() => void> = [];
const session = new Map<string, string>();
Object.assign(globalThis, {
  window: new EventTarget(),
  sessionStorage: {
    getItem: (key: string) => session.get(key) ?? null,
    setItem: (key: string, value: string) => void session.set(key, value),
  },
  document: doc,
  location: { reload: () => reloads++ },
  setInterval: (fn: () => void) => intervals.push(fn),
});
Object.defineProperty(globalThis, 'navigator', { value: { serviceWorker: sw }, configurable: true });

const controllerChange = () => sw.dispatchEvent(new Event('controllerchange'));
const visibility = (hidden: boolean) => {
  doc.hidden = hidden;
  doc.dispatchEvent(new Event('visibilitychange'));
};
const settle = () => new Promise((resolve) => setTimeout(resolve));

let heard = 0;
subscribeStale(() => heard++);
watchUpdates(options);

// The first worker of a fresh install claims the page: not an update
controllerChange();
assert.equal(isStale(), false);

// A build lands before anyone touched the app: it reloads at once
controllerChange();
assert.equal(isStale(), true);
assert.equal(reloads, 1);
reloads = 0;

// After the first tap, a build landing on screen tells the banner and reloads nothing
doc.dispatchEvent(new Event('pointerdown'));
controllerChange();
assert.equal(heard, 2);
assert.equal(reloads, 0);

// Leaving with a field focused: still no reload
doc.activeElement = { matches: () => true };
visibility(true);
assert.equal(reloads, 0);
doc.activeElement = null;

// The app holds the reload (unsaved work), no field focused: it waits until the app lets go
held = true;
visibility(true);
assert.equal(reloads, 0);
held = false;

// In the background with nothing to lose: it reloads, and so it does for a build that lands there
visibility(true);
assert.equal(reloads, 1);
controllerChange();
assert.equal(reloads, 2);

// Coming back looks for a newer build, and so does the hourly timer
visibility(false);
await settle();
assert.equal(updates, 1);
intervals[0]();
await settle();
assert.equal(updates, 2);

// Offline: update() rejects and nothing surfaces
sw.getRegistration = async () => ({ update: () => Promise.reject(new TypeError('offline')) });
visibility(false);
await settle();

// The page opened again in the same tab: a fresh module over a fresh document and
// worker, with the tab's sessionStorage kept. `newer` is whether the server holds a newer build.
let opened = 0;
async function openPage(newer: boolean) {
  const page = {
    doc: Object.assign(new EventTarget(), { hidden: false, activeElement: null as { matches: () => boolean } | null }),
    window: new EventTarget(),
    checks: 0,
    reloads: 0,
  };
  const registration = { installing: null as object | null, update: async () => void page.checks++ };
  if (newer) registration.update = async () => void (page.checks++, (registration.installing = {}));
  const worker = Object.assign(new EventTarget(), { controller: {}, getRegistration: async () => registration });
  Object.assign(globalThis, { document: page.doc, window: page.window, location: { reload: () => page.reloads++ } });
  Object.defineProperty(globalThis, 'navigator', { value: { serviceWorker: worker }, configurable: true });
  const module: typeof import('./pwa.ts') = await import(`./pwa.ts?page=${++opened}`);
  module.watchUpdates(options);
  return { ...module, page, takeOver: () => worker.dispatchEvent(new Event('controllerchange')) };
}

// The server answers as to an older build after a tap: it looks for the new one, and the
// page reloads once that takes over, tapped or not, though never under a focused field
{
  const { buildOutdated, page, takeOver } = await openPage(true);
  page.doc.dispatchEvent(new Event('pointerdown'));
  let reported = 0;
  assert.equal(
    buildOutdated(() => reported++),
    true,
  );
  await settle();
  assert.equal(page.checks, 1);
  page.doc.activeElement = { matches: () => true };
  takeOver();
  assert.equal(page.reloads, 0);
  page.doc.activeElement = null;
  // The next answer of the kind finds the new build already in and reloads at once
  assert.equal(
    buildOutdated(() => reported++),
    true,
  );
  assert.equal(page.reloads, 1);
  assert.equal(reported, 0);
  // The loop guard is kept under the key the app gave
  assert.ok(session.has(OUTDATED_KEY));
}

// The same answer right after that reload is no old build: a bug, and no second reload
{
  const { buildOutdated, page } = await openPage(true);
  assert.equal(
    buildOutdated(() => assert.fail('reported by the caller')),
    false,
  );
  await settle();
  assert.equal(page.checks, 0);
  assert.equal(page.reloads, 0);
}

// No newer build on the server: a bug, reported once for the answers that came while it looked
{
  session.clear();
  const { buildOutdated, page, takeOver } = await openPage(false);
  page.doc.dispatchEvent(new Event('pointerdown'));
  let reported = 0;
  assert.equal(
    buildOutdated(() => reported++),
    true,
  );
  assert.equal(
    buildOutdated(() => reported++),
    true,
  );
  await settle();
  assert.equal(reported, 1);
  // and a build landing later is back to the plain rule: tapped, so the banner asks
  takeOver();
  assert.equal(page.reloads, 0);
}

// A lazy chunk the new deploy removed sends it looking for the new build too
{
  session.clear();
  const { page, takeOver } = await openPage(true);
  page.doc.dispatchEvent(new Event('pointerdown'));
  page.window.dispatchEvent(new Event('vite:preloadError'));
  await settle();
  assert.equal(page.checks, 1);
  takeOver();
  assert.equal(page.reloads, 1);
}

console.log('pwa: ok');
