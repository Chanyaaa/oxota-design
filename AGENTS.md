# Agent rules

This repository is the design system several of the club's apps install by git tag. Read this file in full, then `README.md` and `DESIGN.md`, before you change anything.

The rules the club's repositories share reach the session from the `oxota-agents` plugin, which prints them at its start. This file holds what is true of this package alone, and the places where it differs from them.

## Rules of this package

- `tokens.css` stays plain CSS, with no Tailwind directives: sites without Tailwind link it directly. Tailwind-only rules go into `tailwind.css`.
- The frontmatter of `DESIGN.md` holds the same values as the CSS. Change both, then run `npm test`.
- Never edit an `--ox-*` value to taste: they are pasted from the club's WordPress theme.
- No runtime dependencies and no build step: the files, `ui.tsx` included, are used as they are. React, `react-dom` and `lucide-react` are the apps' own (peer dependencies); the devDependencies only run the checks. Ask before you add a dependency of any kind.
- `ui.tsx` has no words of its own: every text comes in a prop, in the app's language. `npm test` fails on a `t()` call or a `react-i18next` import there.
- Only what two apps need the same belongs here; one app's rules stay in that app. What only one app needs from a shared primitive becomes a prop here, not a fork there.

## Skills

The shared table applies. Two things differ here: the apps' rows for the database, Supabase, the run-local stack and Playwright do not apply, because this package has none of them; and the review is not optional, so `mattpocock-skills:code-review`, then `ponytail:ponytail-review`, run after the work on every change, in the order of the shared `docs/implement.md` (commit and push, then the reviews).

## Check before you say "done"

| You changed                                 | Run                                                                      |
| ------------------------------------------- | ------------------------------------------------------------------------ |
| `tokens.css`, `tailwind.css` or `DESIGN.md` | `npm test` (the colours of the CSS and of the frontmatter must be equal) |
| `ui.tsx` or its test                        | `npm test` and `npm run lint`                                            |
| Any other TypeScript or JavaScript          | `npm run lint`, then `npm test`                                          |
| Anything else                               | `npm test`                                                               |

`npm test` starts with `npm run format:check` (`prettier --check .`), so every change meets it. `npx prettier --write <file>` fixes a file.

Run `npm install` once if `node_modules` is missing. Look at a visual change in an app, in both themes, before you call it done: say in the report when you could not.

## Git and release

- The PR goes into `main`, not into `dev` as the shared rules say: the apps use `dev`, and this package has no `dev` branch and no deploy, because the tag is its release. The rest of that rule holds, the link for the owner and the body included.
- Every change to a file in `package.json` `files` ships as a new version (a change to this file or the tests alone does not): raise `version` in `package.json` in the same commit. You may tag it yourself: `git tag vX.Y.Z` on that commit, then `git push origin vX.Y.Z`. The apps install by tag, so the tag is the release.
- A cloud session cannot push a tag (HTTP 403), so the owner makes it in the browser. Give the owner the link `https://github.com/Chanyaaa/oxota-design/releases/new?tag=vX.Y.Z&target=<branch of the PR>&title=vX.Y.Z` and the steps in this order: first create the tag («Publish release»), then merge the PR. The merge deletes the branch, and after it the target is `main`.
- Do not tag while `npm test` or `npm run lint` fails or was not run. Do not move or delete a tag that is pushed: raise the version instead.
- A new token, primitive or optional prop, or a changed value, is a minor version. A bug fix is a patch. Removing or renaming a token, a utility, a file, a primitive or a prop, or adding a required prop, breaks the apps and is a major version.

## Keep the docs true

- `README.md` and `DESIGN.md` describe what the package offers and have to match the files. When a change alters a token, a primitive, a prop, the files in the package or the steps in «Changing it», update them in the same change. A bug fix or a refactor that leaves all of that as described needs no README change.
- Update this file in the same change when a rule here no longer matches the repository, or when the owner corrects how you work here and the code does not show why. Leave out what the code, the README or a test already says.
