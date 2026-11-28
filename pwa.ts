/* ==========================================================================
   A new build reaches an installed app in the background: the service worker
   (registerType 'autoUpdate') installs, takes over and drops the old precache,
   yet the page on screen keeps running the old code until something reloads
   it. Someone may be typing, so the page reloads itself only while the app is
   in the background or still untouched since it opened, and otherwise the
   app's banner asks. Once the server has answered as to an older build, the
   screen is broken anyway, and a tap no longer holds the reload back.
   ========================================================================== */

// A PWA brought back from the background is not a navigation, and the browser
// looks for a new worker only on a navigation: an app that is never closed
// would otherwise not find a build for days
const CHECK_EVERY_MS = 60 * 60 * 1000;
const RELOAD_LOOP_MS = 60 * 1000;

export interface WatchOptions {
  /** True while the app has work a reload would lose, such as unsaved changes. A field that lost focus is not seen by the module. */
  isHeld: () => boolean;
  /** The sessionStorage key where a reload caused by `buildOutdated` is noted. Each app keeps its own. */
  outdatedKey: string;
}

let stale = false;
const listeners = new Set<() => void>();
let options: WatchOptions | undefined;

export const subscribeStale = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True once a newer build is installed and this page still runs the old one */
export const isStale = (): boolean => stale;

// A half-typed field that has lost focus is not noticed here: the app covers it with `isHeld`
const hasUnsavedInput = (): boolean =>
  !!options?.isHeld() || !!document.activeElement?.matches('input, textarea, select');

// Until the first tap or key nobody can have typed anything: an app just opened picks up the new build at once
let touched = false;

// The server answered as to an older build: the screen is broken already, so a tap no longer holds the reload back
let outdated = false;

const reloadIfSafe = (): void => {
  if (!stale || !(document.hidden || !touched || outdated) || hasUnsavedInput()) return;
  // Stops a reload loop: if the new build gets the same "outdated" answer, reloading again cannot help
  if (outdated && options) sessionStorage.setItem(options.outdatedKey, String(Date.now()));
  location.reload();
};

/** Asks the server for a newer worker; true when one is on its way in */
const findBuild = (): Promise<boolean> =>
  Promise.resolve(navigator.serviceWorker?.getRegistration())
    .then(async (registration) => {
      await registration?.update();
      return !!(registration?.installing || registration?.waiting);
    })
    .catch(() => false);

/**
 * A server answer a newer schema gives an older build: looks for the new build and reloads into
 * it. False right after a reload it caused, when the answer is a bug for the caller to report;
 * `report` runs if the server turns out to hold no newer build. Needs `watchUpdates` to have run.
 */
export function buildOutdated(report: () => void): boolean {
  if (!options) throw new Error('buildOutdated needs watchUpdates to run first');
  if (Date.now() - Number(sessionStorage.getItem(options.outdatedKey)) < RELOAD_LOOP_MS) return false;
  if (!outdated) {
    outdated = true;
    void findBuild().then((newer) => {
      if (newer || stale) return;
      outdated = false;
      report();
    });
  }
  reloadIfSafe();
  return true;
}

export function watchUpdates(watch: WatchOptions): void {
  options = watch;
  const sw = navigator.serviceWorker;
  // Undefined outside a secure context
  if (!sw) return;

  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, () => (touched = true), { capture: true, once: true });
  }

  // The first worker of a fresh install claims the page too and fires the same
  // event: that is not an update
  let controlled = sw.controller !== null;
  sw.addEventListener('controllerchange', () => {
    if (controlled) {
      stale = true;
      listeners.forEach((listener) => listener());
      reloadIfSafe();
    }
    controlled = true;
  });

  // The chunk is gone from the host; the error itself still throws, and the app's crash boundary reports it
  window.addEventListener('vite:preloadError', () => buildOutdated(() => {}));

  const check = () => void findBuild();
  setInterval(check, CHECK_EVERY_MS);
  document.addEventListener('visibilitychange', () => (document.hidden ? reloadIfSafe() : check()));
}
