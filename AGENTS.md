# Agent rules

This repository is the design system several of the club's apps install by git tag. Read this file in full, then `README.md` and `DESIGN.md`, before you change anything.

## Rules of this package

- `tokens.css` stays plain CSS, with no Tailwind directives: sites without Tailwind link it directly. Tailwind-only rules go into `tailwind.css`.
- The frontmatter of `DESIGN.md` holds the same values as the CSS. Change both, then run `npm test`.
- Never edit an `--ox-*` value to taste: they are pasted from the club's WordPress theme.
- No runtime dependencies and no build step: the files, `ui.tsx` included, are used as they are. React, `react-dom` and `lucide-react` are the apps' own (peer dependencies); the devDependencies only run the checks. Ask before you add a dependency of any kind.
- `ui.tsx` has no words of its own: every text comes in a prop, in the app's language. `npm test` fails on a `t()` call or a `react-i18next` import there.
- Only what two apps need the same belongs here; one app's rules stay in that app. What only one app needs from a shared primitive becomes a prop here, not a fork there.
- UI work uses the tokens, not raw colours or pixel font sizes. Interactive elements are at least 44 px high. Shrink a target for a mouse with `pointer-fine:`, never with a width breakpoint.
- Comments are in English and say why, not what. Delete a comment that only restates its code.
- Replies to the owner are in Russian, the final report and questions included. Code, comments, commit messages and identifiers stay in English.
- No secrets in the repository.

## Skills

Before a task, invoke every skill this table maps it to. A skill the session does not have is named as skipped in the final report. The apps' rows for the database, Supabase, the run-local stack and Playwright do not apply: this package has none of them.

| Task | Skill |
|---|---|
| Any design, planning or code | `ponytail:ponytail` (it never cuts validation, security or the checks below) |
| New feature or behaviour change, idea still vague | `mattpocock-skills:grilling` |
| Writing new logic | `mattpocock-skills:tdd`: a new test is run and seen to fail for the right reason before the code that makes it pass |
| Bug, failing test, unexpected behaviour | `mattpocock-skills:diagnosing-bugs` |
| UI/UX design decisions, tokens, a primitive's look | `impeccable:impeccable` |
| New or changed English prose: README, DESIGN.md, PR descriptions, issue text | `asd-ste100:asd-ste100` in STE-flavored mode, then `humanizer:humanizer` only on phrases that sound like a template, never to lengthen a sentence or swap a term for a synonym |
| After the work, before the commit | `mattpocock-skills:code-review`, then `ponytail:ponytail-review` |

## Check before you say "done"

| You changed | Run |
|---|---|
| `tokens.css`, `tailwind.css` or `DESIGN.md` | `npm test` (the colours of the CSS and of the frontmatter must be equal) |
| `ui.tsx` or its test | `npm test` and `npm run lint` |
| Any other TypeScript or JavaScript | `npm run lint`, then `npm test` |
| Anything else | `npm test` |

Run `npm install` once if `node_modules` is missing. If you could not run a check, say so. Never report one as passed that you did not run. Look at a visual change in an app, in both themes, before you call it done: say in the report when you could not.

## Git and release

- Work on the branch of the session (`ccr-…` or `claude/…`). Never push to `main`, and never rewrite history on a branch you did not open.
- Commit a finished change without waiting to be asked: one short subject line, in the style of `git log`. In a cloud session the container is thrown away, so push the branch too.
- When the work is finished and pushed, open one PR into `main` yourself (the apps use `dev`; this package has no `dev` branch and no deploy, and the tag is its release) and give the owner the link. First check that no open PR has this branch as head; if one exists, push to it. The body says what changed, which checks ran, and which stayed unconfirmed (named, never reported as passed). Never merge or approve it.
- Every change to a file in `package.json` `files` ships as a new version (a change to this file or the tests alone does not): raise `version` in `package.json` in the same commit. You may tag it yourself: `git tag vX.Y.Z` on that commit, then `git push origin vX.Y.Z`. The apps install by tag, so the tag is the release.
- Do not tag while `npm test` or `npm run lint` fails or was not run. Do not move or delete a tag that is pushed: raise the version instead.
- A new token, primitive or optional prop, or a changed value, is a minor version. A bug fix is a patch. Removing or renaming a token, a utility, a file, a primitive or a prop, or adding a required prop, breaks the apps and is a major version.

## Keep the docs true

- `README.md` and `DESIGN.md` describe what the package offers and have to match the files. When a change alters a token, a primitive, a prop, the files in the package or the steps in «Changing it», update them in the same change. A bug fix or a refactor that leaves all of that as described needs no README change.
- When something no longer exists, remove it: the code, the test, the doc line. Do not comment it out or keep it "for later"; git keeps the history.
- Update this file in the same change when a rule here no longer matches the repository, or when the owner corrects how you work here and the code does not show why. Leave out what the code, the README or a test already says.
