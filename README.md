# @oxota/design

The design system of the «Охота» billiard club in Kharkiv: fonts, colour tokens, the Tailwind v4 theme, the brand icons and the React primitives the club's apps build their screens from. Арена and the banquet app use it; the club's site will. The rules for using it are in [DESIGN.md](DESIGN.md).

| File           | What it is                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tokens.css`   | Plain CSS with no build step: the `@font-face` rules, the `--ox-*` club palette and the roles screens paint with, in both themes. A page without Tailwind links it as it is.                                                                                                                                                                                                                                                                                         |
| `tailwind.css` | For a Tailwind v4 app. It imports `tokens.css` and adds the roles as utilities (`bg-surface`, `text-fg-2`), the type scale (`text-meta`, `text-caption`), radii, the header shadow, easings and animations, the `short:` variant (a phone on its side), base styles and a few utilities (`.tnum`, `.caps-label`, `.pb-safe`, `.px-safe`, `.no-scrollbar`, `.select-arrow`). It also points Tailwind at `ui.tsx` and holds the page still while a `<dialog>` is open. |
| `ui.tsx`       | The primitives the apps share, imported as `@oxota/design/ui`: buttons, cards, badges, fields, segmented choice, tabs (with a count or a mark for what is in play), the modal, toasts, the inline confirm and the placeholders. TypeScript source with no words of its own.                                                                                                                                                                                          |
| `theme.tsx`    | The colour theme, imported as `@oxota/design/theme`: `ThemeProvider` and `useTheme`. Dark by default, the choice kept in `localStorage`, two tabs in step, the browser status bar following the theme, and the light theme for a printout. TypeScript source with no words of its own.                                                                                                                                                                               |
| `pwa.ts`       | The update watcher of an installed app, imported as `@oxota/design/pwa`: `watchUpdates`, `buildOutdated`, `subscribeStale` and `isStale`. It finds a new service worker and reloads the page at a safe time. TypeScript source with no words of its own.                                                                                                                                                                                                             |
| `fonts/`       | Roboto 400–700 and Playfair Display 700: Google's cyrillic, latin and math woff2 subsets for pages, and static TTF of the same three faces for PDF generators, with their SIL Open Font License texts.                                                                                                                                                                                                                                                               |
| `assets/`      | The club's emblem, its wordmark (one file for a light page, one for a dark page), the favicon and the install icons (192, 512, maskable 512, Apple touch).                                                                                                                                                                                                                                                                                                           |
| `DESIGN.md`    | The roles, the components and the rules. Its frontmatter carries the values for design tools, and `npm test` checks the colours against `tokens.css`.                                                                                                                                                                                                                                                                                                                |

## Using it in an app

Install a tagged version:

```sh
npm install github:Chanyaaa/oxota-design#v1.1.0
```

In a Tailwind v4 app, import it right after Tailwind and put the app's own rules below:

```css
@import 'tailwindcss';
@import '@oxota/design/tailwind.css';
```

Dark is the default; `data-theme="light"` on `<html>` switches to light.

The pages, the web manifest and the static pages expect the icons at the site root (`/favicon.svg`, `/icon-192.png`, …). Vite takes a single `public/` folder, so Арена serves and emits the files in `assets/` with a small plugin, `brandAssets` in its `vite.config.ts`; a new app can copy it.

A site without Tailwind links `tokens.css` and keeps `fonts/` beside it, since the font URLs are relative.

### The primitives

```tsx
import { Button, Modal, useToast } from '@oxota/design/ui';
```

They need React 19, `react-dom` and `lucide-react` in the app (peer dependencies) and nothing else. `ui.tsx` is TypeScript source with no build step: the app's Vite builds it and the app's type check reads it like its own code. `tailwind.css` registers it with `@source`, so its classes reach the app's CSS with no setup in the app.

The package holds no text in any language. Four primitives take their words as props, and each app wraps them once in its own `components/ui.tsx` with its translations, so its screens never pass them:

| Primitive       | Its words                                          |
| --------------- | -------------------------------------------------- |
| `Modal`         | `closeLabel`, the name of the close button         |
| `ConfirmInline` | `confirmLabel` and `cancelLabel`                   |
| `Spinner`       | `label`, what a screen reader hears while it turns |
| `ToastProvider` | `labels: { undo, retry, close }`                   |

`useToast().success` returns the toast's id; `dismiss(id)` sends that toast away if it is still the one on screen, for an undo that has gone stale.

An option of `Segmented` takes an optional `disabled`: it cannot be chosen, and a screen reader says so. The app shows the reason beside the choice.

Toasts stand 1rem above the bottom of the screen plus `--bar-lift`, which the app sets to the height of whatever bar it fixes along the bottom (a tab bar, an order's total). A modal needs no scroll lock of its own: `body:has(dialog)` in `tailwind.css` holds the page still while a dialog is in the DOM.

### The theme

```tsx
import { ThemeProvider, useTheme } from '@oxota/design/theme';

<ThemeProvider storageKey="banket.theme">…</ThemeProvider>;
```

Each app passes its own `storageKey`. The app's `index.html` keeps a small script that reads the same key and sets `data-theme` on `<html>` before the first paint. The script stays in the app, because it runs before any module loads. When you change the key, change it in both places.

`useTheme()` returns `{ theme, setTheme, toggleTheme }`. During a printout the page uses the light theme and returns to the chosen theme afterwards.

### The update watcher

```ts
import { buildOutdated, isStale, subscribeStale, watchUpdates } from '@oxota/design/pwa';

watchUpdates({ isHeld: () => editorHasChanges(), outdatedKey: 'banket.outdatedReload' });
```

The app registers its service worker with `registerType: 'autoUpdate'`, so a new worker takes over by itself. Call `watchUpdates` once, at the start of the app. It looks for a new service worker every hour and each time the app returns from the background.

The page reloads itself only when the app is hidden or untouched since it opened, and only when no field is focused. `isHeld` also holds the reload while it returns `true`. Pass the state of your editor or your leave guard.

`outdatedKey` is the `sessionStorage` key where a reload caused by `buildOutdated` is noted. Each app uses its own key. A second reload of this kind does not happen within 60 seconds.

`buildOutdated(report)` is for the moment the server answers as to an older build. It looks for the new build and reloads into it. It returns `false` right after such a reload. Then the answer is a bug, and the caller reports it. `report` runs when the server has no newer build. Call `watchUpdates` first: `buildOutdated` throws before it.

A lazy chunk that a new deploy removed (`vite:preloadError`) starts the same search.

`subscribeStale(listener)` tells the app when a new build is installed and the page still runs the old one. `isStale()` returns the same fact. The app shows its own banner then.

## Changing it

1. Edit `tokens.css` or `tailwind.css`, and keep the frontmatter of `DESIGN.md` equal to them. `npm test` fails when a colour differs.
2. `--ox-*` values change only by pasting from the club's WordPress theme.
3. A primitive changes in `ui.tsx`. What only one app needs becomes a prop, never a fork in that app. Run `npm install` once, then `npm test` (the Prettier check from `npm run format:check`, the colours, and what the primitives render) and `npm run lint` (the type check and the React hooks rules).
4. Raise `version` in `package.json`, commit, and tag it: `git tag vX.Y.Z && git push --tags`. A new token, primitive or optional prop, or a changed value, is a minor version. A removed or renamed token, utility, file, primitive or prop, or a new required prop, breaks the apps and is a major version.
5. In each app, install the new tag, copy the changed values into the app's `DESIGN.md` frontmatter (Арена's `npm test` names the keys), and look at its screens in both themes.

To try an unreleased change in an app, install the folder as a copy: `npm install --install-links ../oxota-design` (the path from the app). A plain link is a symlink out of the app, and Vite's dev server refuses to serve the fonts through it (403). Go back to a tag before pushing the app.

## Cloud sessions

Claude Code on the web runs each session in a fresh container. Its environment's settings on claude.ai need `chanyaaa/oxota-agents` in the **Repositories** list, beside this one, so it is cloned as a sibling: it carries the rules, docs and scripts the club's repositories share, and its plugin prints them into every session. The setup script lives in those settings, not here; this is a copy, so it can be restored if the environment is rebuilt:

```bash
[ -d oxota-agents ] && bash oxota-agents/setup.sh || echo "WARNING: oxota-agents is not in this environment's repositories"
```

`oxota-agents/setup.sh` installs the plugins every repository of the club shares, then runs `npm ci` and `.claude/setup.sh` in each sibling checkout that has them. This package needs no plugin of its own, so it has no `.claude/setup.sh`.

## What stays in the apps

Layout, the words, and the pieces only one app needs: Арена's `FlipList`, `Toggle`, `NameLine`, `VersusLine` and `Changed`, the banquet app's `PhoneInput` and `Thumb`, and rules such as Арена's alarm flash or the padding under its bottom menu. Move a piece here once two apps need it the same.
