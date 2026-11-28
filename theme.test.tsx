/**
 * The theme as the apps get it. There is no DOM here, so the provider is rendered to a string (its
 * first state) and the two listeners it installs are called on their own against a fake window.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, test } from 'node:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { listenForStorage, lightWhilePrinting, storedTheme, ThemeProvider, useTheme } from './theme.tsx';

const KEY = 'app.theme';

let saved: Record<string, string>;
let root: { dataset: Record<string, string> };
let window: EventTarget;
let storageThrows: boolean;

const define = (name: string, value: unknown) =>
  Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

beforeEach(() => {
  saved = {};
  storageThrows = false;
  root = { dataset: {} };
  window = new EventTarget();
  define('window', window);
  define('document', { documentElement: root, querySelector: () => null });
  define('localStorage', {
    getItem: (key: string) => {
      if (storageThrows) throw new Error('blocked');
      return saved[key] ?? null;
    },
    setItem: () => {},
  });
});

afterEach(() => {
  for (const name of ['window', 'document', 'localStorage']) delete (globalThis as Record<string, unknown>)[name];
});

const Probe = () => <b>{useTheme().theme}</b>;
const render = () =>
  renderToStaticMarkup(
    <ThemeProvider storageKey={KEY}>
      <Probe />
    </ThemeProvider>,
  );

test('no words of its own: the apps pass every text in, in their language', () => {
  const source = readFileSync(new URL('./theme.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /react-i18next|useTranslation|\bt\(/);
});

test('the status-bar colours are the page colours of tokens.css', () => {
  const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
  const hex = [...css.matchAll(/--ox-background:\s*rgb\((\d+) (\d+) (\d+)\)/g)].map(
    ([, ...rgb]) => '#' + rgb.map((n) => Number(n).toString(16).padStart(2, '0')).join(''),
  );
  // the dark value comes first in tokens.css, the light one second
  const color = (theme: string) => {
    const source = readFileSync(new URL('./theme.tsx', import.meta.url), 'utf8');
    return source.match(new RegExp(`${theme}: '(#[0-9a-f]{6})'`))?.[1];
  };
  assert.deepEqual([color('dark'), color('light')], hex);
});

test('dark is the default', () => {
  assert.match(render(), /<b>dark<\/b>/);
});

test("a saved theme is the one under the app's own key", () => {
  saved[KEY] = 'light';
  saved['other.theme'] = 'dark';
  assert.match(render(), /<b>light<\/b>/);
});

test('a value that is no theme is ignored', () => {
  saved[KEY] = 'sepia';
  assert.equal(storedTheme(KEY), 'dark');
});

test('a storage that throws leaves the default theme', () => {
  storageThrows = true;
  assert.match(render(), /<b>dark<\/b>/);
});

const storageEvent = (key: string, newValue: string | null) =>
  Object.assign(new Event('storage'), { key, newValue });

test("another tab's change under the app's key reaches this tab, and no other change does", () => {
  const seen: string[] = [];
  const stop = listenForStorage(KEY, (theme) => seen.push(theme));
  window.dispatchEvent(storageEvent(KEY, 'light'));
  window.dispatchEvent(storageEvent('other.theme', 'light'));
  window.dispatchEvent(storageEvent(KEY, 'sepia'));
  window.dispatchEvent(storageEvent(KEY, null));
  assert.deepEqual(seen, ['light']);
  stop();
  window.dispatchEvent(storageEvent(KEY, 'dark'));
  assert.deepEqual(seen, ['light']);
});

test('a printout is light while it lasts, then the chosen theme comes back', () => {
  root.dataset.theme = 'dark';
  const stop = lightWhilePrinting('dark');
  window.dispatchEvent(new Event('beforeprint'));
  assert.equal(root.dataset.theme, 'light');
  window.dispatchEvent(new Event('afterprint'));
  assert.equal(root.dataset.theme, 'dark');
  stop();
  window.dispatchEvent(new Event('beforeprint'));
  assert.equal(root.dataset.theme, 'dark');
});
