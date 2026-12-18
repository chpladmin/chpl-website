# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Web UI for CHPL (Certified Health IT Product List), a healthit.gov site. A React single-page app routed with @uirouter/react. Yarn 2+ (the version in `package.json`'s `packageManager` field) is required — run `corepack enable` if `yarn` isn't already the right version.

## Commands

```
yarn install                        # install deps
yarn start                          # dev server at localhost:3000, proxies /rest to local backend at localhost:8181/chpl-service
yarn start:dev                      # same, but proxies /rest to https://chpl-dev.healthit.gov/rest
yarn start:prod                     # dev server with production JS minification/packaging
yarn start:prod:dev                 # production build settings + DEV environment data
yarn build                          # production webpack build to dist/
yarn lint                           # eslint against src
yarn lint:fix                       # eslint --fix; pass a path to fix a single file, e.g. yarn lint:fix src/app/path/to/file.jsx
yarn test                           # jest + @testing-library/react in jsdom
```

Tests run on jest + `@testing-library/react` in a jsdom environment, configured in `jest.config.js` with shared setup and asset stubs under `test/`.

Coverage is still thin. **Grow it with every significant change.** Whenever a change alters functionality in a meaningful way, add tests that cover both sides of it:

- **Before:** the existing behavior that must keep working, pinned so the change can't silently break it.
- **After:** the new or changed behavior itself.

Small, presentation-only or purely mechanical changes don't need new tests.

Two things to know before adding tests:

- **Name test files `*.test.jsx`, never `*.test.js`.** The `require.context` sweeps in `src/app/pages/*/index.js` match every `.js` file, so a `.test.js` file under those trees would be pulled into the application bundle.
- **Jest does not inherit `.babelrc`.** That config targets browsers and injects core-js 2 polyfills via `useBuiltIns: usage`; `jest.config.js` supplies its own inline babel config targeting the current node instead. Its `modulePaths` mirrors webpack's `resolve.modules`, so bare imports like `components/util` resolve the same way in tests.

Local backend proxy target defaults to `http://localhost:8181/chpl-service`; requests to `/rest/*` are rewritten and proxied there (or to the DEV env with `--env useDev`).

## Testing environments

**All testing is performed in the QA environment.** Write test steps against QA by default, and don't spread cases across environments without a reason.

The one exception is comparison against production behaviour — "does this still look/behave the way it does in PROD?", "confirm no regression versus current PROD". **Do that in STG, not PROD.** STG is the production-comparable environment; never write a test step that asks someone to exercise a change in PROD itself.

Note that this is separate from the local dev-server targets above: `yarn start:dev` proxies to `chpl-dev.healthit.gov` for local development, which is not the same thing as where testing happens.

## Architecture

**This is a React app.** AngularJS has been removed; if you find any leftover AngularJS code or references, remove them. `src/app/index.js` configures the router and mounts a single React root into `#root`; routing is `@uirouter/react`.

### Routing

Everything router-related lives in `src/app/router/`:

- `create-router.js` — builds a `UIRouterReact` instance. Manual bootstrapping **must** register `servicesPlugin` as well as a location plugin, or transitions fail with `cannot read 'defer'`.
- `router.js` — the app's single instance, exported so non-React code can reach it. Deliberately holds **no** states or hooks: registering them here would import every page component, and those import `services/navigation.service`, which imports this file — an import cycle.
- `configure.js` — registers the state tree and global hooks. Called once from the entry.
- `states/` — one file per feature area, aggregated by `states/index.js`.
- `hooks.js` — the url rules, page title, role guard and error handling.
- `views/` — small shell components for route parents that render more than a bare outlet.
- `passthrough-view.jsx` — for parents that only host a child.

Things worth knowing before changing routes:

- **URLs are hash-based** (`#/search`) via `hashLocationPlugin`. A lot of markup hard-codes `#/...` hrefs, so switching to pushState is not a small change.
- **A parent state with no `component` renders nothing**, including its children. Parents that only host a child must use `PassthroughView`; there is a test asserting both halves of this.
- **Url params do not reach components as props.** `UIView` forwards resolves (and `transition`), not params, so a state needing `id` declares a resolve for it.
- **`data` is inherited from parent states through the prototype chain.** Two surveillance states get their `roles` this way, so never spread or serialise a state's `data` — the inherited keys vanish and the route opens up. `router/configure.test.jsx` pins the effective role gate for every protected state.
- **Login landing:** `getLoginLandingState(user)` in `services/auth.service` names the state a role is sent to right after signing in (ONC → `compliance-dashboard`; null for everyone else). `ChplLogin`'s `dispatch('loggedIn', user)` carries the user to its three hosts (header toggle, login page, forgot-password page). An ONC user goes to the dashboard on every one of those paths, including when the auth guard bounced them to `/login` from another page; every other role returns to the page they asked for, or stays where they were. Only the header toggle shows the welcome message, and only once the dashboard transition succeeds. A page reload with an existing session is not a login and does not redirect.
- **Do not call `router.start()`.** The `<UIRouter>` component starts it, and starting twice throws.
- `src/app/services/navigation.service.js` is the single seam for imperative navigation; prefer it (or the `@uirouter/react` hooks) over touching the router directly.

### Per-page React files

Most pages/features under `src/app/pages/**` and `src/app/components/**` split into two files:
- `x.jsx` — the container: fetches data via react-query hooks from `api/*`, holds local state/context, has no markup logic of its own. A route points straight at it, and a page renders its own `ChplPageHeader` / `ChplPageBody`.
- `x-view.jsx` — presentational component, receives data/handlers as props.

Don't add a `x-wrapper.jsx` that only passes props through to `x.jsx`; `AppWrapper` is mounted once in `router/app-root.jsx`, not per page. When a component is a page on its own route but is also embedded in other pages without the page frame, its route gets a `x-page.jsx` that adds the frame around it (e.g. `components/change-request/change-requests-page.jsx`). The remaining `*-wrapper.jsx` files are real providers (`app-wrapper`, `api-wrapper`, `flag-wrapper`, `user-wrapper`, `snackbar-wrapper`, `url-checker-wrapper`).

### Loading states

Every page that waits on data, public or behind a login, shows a skeleton in its own shape while it loads. It's built from `ChplSkeletonCard`, `ChplLoadingPage`, `ChplLoadingSection` and `ChplLoadingCards` in `components/util`, and it's never a spinner or a blank page. Loose shapes go inside a real `Card` only when the card holds fixed text, such as a static header or field labels: that text stays real and the shapes stand in for the data. Otherwise the card is drawn as a `ChplSkeletonCard`. A new page or feature that loads data defines its `ChplXLoading` skeleton in its own file, just above the page component, and renders it with `ChplSkeletonGate` in place of the part that waits, so the page header stays real. The rules, the components and the react-query v4 gating traps are in `src/app/components/util/LOADING-SKELETONS.md`; follow it.

### Provider stack

`src/app/app-wrapper.jsx` composes the global provider tree every page mounts into (Redux `Provider` → `CookiesProvider` → MUI `ThemeProvider` → Snackbar → `ApiWrapper` (axios + react-query) → `UserWrapper` → `FlagWrapper` (feature flags) → analytics/hash contexts → `ChplAppLayout`). When adding a new cross-cutting concern, it likely belongs as another layer here rather than threaded through props.

- **Redux** (`@reduxjs/toolkit`, `src/app/store.js`): five slices, three of them persisted to `localStorage` under key `chplState` via custom middleware.
  - `browserInfo` (persisted): the API location and key, previously compared and viewed listing ids, favorited listing ids, the CMS IDs entered on the CMS ID Reverse Lookup page, and the listings in the compare and CMS ID widgets. The widget lists hold `summarizeListing` summaries (`services/listing.service`), not whole listings.
  - `userInfo` (persisted): the logged-in user.
  - `widget` (persisted): which widget panel is open, `'cms'`, `'compare'` or `null`; opening one closes the other.
  - `actionBar` (never persisted): the page's action bar.
  - `pageState` (never persisted): what a page remembers while the user moves around the app, such as a table's sort, page and page size, or a filter panel's selections and search term, keyed by the page's `storageKey`. Read and write it with `usePageState(key, default)` from `components/page-state`, which works like `useState`. A reload starts it empty.

  Keep browser-side state in a slice, not in `localStorage` or `sessionStorage` keys of its own: a persisted slice for state that should survive a reload, `pageState` for state that shouldn't. When moving an existing `localStorage` key into a persisted slice, carry its value over once in `store.js` and then delete the key, as `LEGACY_KEYS` does. Session-only values aren't carried over. Most other shared state uses React Context instead of Redux; check `src/app/shared/contexts/` before adding a new Redux slice.
- **Data fetching**: `@tanstack/react-query`, with hooks defined per-domain in `src/app/api/*.jsx` (e.g. `useFetchAcbs`, `useFetchCriteria`). `src/app/api/api-wrapper.jsx` sets up the shared `QueryClient` and axios provider; devtools show automatically in dev mode.
- **Contexts**: `src/app/shared/contexts/` holds domain contexts (analytics, developer, flags, hash, listing, pending-listing, user, etc.) re-exported from `contexts/index.js`.
- **Shared PropTypes shapes**: `src/app/shared/prop-types/` — reuse these shapes for domain objects (listing, developer, acb, criterion, ...) instead of redefining inline.

### Module resolution

Webpack's `resolve.modules` includes `src/app`, so imports write as if `src/app` were a root, e.g. `import ApiWrapper from 'api/api-wrapper'`, `import { AnalyticsContext } from 'shared/contexts'`, `import AppWrapper from 'app-wrapper'`. Don't use relative `../../..` paths across top-level directories (`api/`, `components/`, `pages/`, `services/`, `shared/`, `themes/`) — use the bare-style import instead, matching existing files. ESLint's `import/resolver` is configured the same way (`moduleDirectory: ["src/app", "node_modules"]`).

### Sorting

Sort human-readable strings with `compareStrings` from `services/sort.service` (negate it, or swap the arguments, for descending). It ignores case and accents, orders numbers inside text by value ("item2" before "item10"), returns 0 for equal strings, and puts null/undefined last. It is built on one shared `Intl.Collator`. Don't use `<`/`>` on display strings (that puts every capital letter first), and don't call `localeCompare` with an options object inline (it builds a collator per comparison, which is very slow on long lists). `sortComparator` from `components/util/sortable-headers` and the default filter `sortValues` already use it.

Two exceptions keep exact comparisons:

- **Codes and query parts** — CHPL product numbers, friendly ids, query-string building, Before/After filter keys — where order is structural rather than alphabetical. Fixed-order helpers like `sortCriteria` and `sortCqms` stay as they are.
- **The history and activity compare services** (`pages/listing/history/*.service.js`, `pages/reports/activity/services/*`, `components/activity/services/*`), whose `sort` options double as an equality test: 0 means "same item", so a case-insensitive compare there would hide a case-only rename.

### Webpack entry point

`webpack.config.js` defines a single `app` entry. Don't add per-area entries: each one pulls in its own duplicate copy of the shared code.

### Build-time globals

`webpack.DefinePlugin` injects `DEVELOPER_MODE` and `ENABLE_LOGGING` based on `NODE_ENV`. Reference these as bare globals (with `/* global DEVELOPER_MODE */` eslint comment) rather than `process.env`.

### Deployment

`Dockerfile` is a two-stage build: `yarn build` output (`dist/`) is served by Apache (`httpd:2.4-alpine`) on port 3000, with `apache-config/proxy.conf` handling API proxying in the container.

## Scripts under `.github/` (nightly security scan and automated dependency fixes)

`.github/workflows/nightly-security-scan.yml` and `.github/scripts/` run the nightly Trivy scan and the automated fixes for npm dependency findings. Their tests are **not** in this repository: they are part of the team's internal process, so they live in the private `chpl-documentation` repository (`scripts/nightly-scan-tests/`, which has a README), as does the runbook (`docs/nightly_security_scan.md`). Run them by hand against a `chpl-website` checkout by setting `CHPL_WEBSITE_DIR`; no workflow runs them. Do not add Python tests or Python config to this repository, and keep CVE details out of logs, branch names, commit messages and PR text, because this repository is public.

## Linting

ESLint config (`.eslintrc`) extends `airbnb` + React/React Hooks recommended rules, uses `babel-eslint` parser. `.eslintignore` excludes generated/legacy files (`cap*.js`, `certid*.js`, `swagger*.js`, `index.constants.js`, `lib/*`, `*.mock.js`). Notable non-default rules: `max-len` is off, `import/order` requires newlines between groups, `react/require-default-props` is off. Webpack itself runs eslint and can fail the build on lint errors depending on severity.

### Import order in .jsx files

Group imports into three blocks, separated by a blank line, in this order:
1. External packages (`react`, `react-redux`, `axios-jwt`, `@mui/material`, ...).
2. Relative imports (`./`, `../`) — there aren't many of these; they're typically co-located files or a subfolder of the importing file.
3. Bare imports resolved from `src/app` as root (e.g. `api/acbs`, `components/util`, `shared/contexts`, `services/analytics.service`), alphabetized by path, e.g. `api/acbs` before `components/util` before `shared/contexts`.

Within any named (non-default) import, alphabetize the imported names, e.g. `import { setLoginState, setUser } from 'components/login/userInfo.slice';` (not `{ setUser, setLoginState }`).

Keep up to three names on one line. From four names, the point where the airbnb `object-curly-newline` rule requires wrapping, put **every name on its own line**, with a trailing comma, rather than several to a line:

```
import { Box, Container } from '@mui/material';

import {
  Box,
  Container,
  Drawer,
  Table,
} from '@mui/material';
```

not `import {⏎  Box, Container, Drawer, Table,⏎} from '@mui/material';`. The same goes for a default plus named import (`import React, {⏎  useEffect,⏎  useMemo,⏎  …⏎} from 'react';`) and for `export { … } from`. An import of three names or fewer stays on one line even though lint would allow wrapping it. No lint rule enforces any of this, so apply it by hand. Existing code doesn't follow it everywhere yet: convert the imports in files a change already touches, but don't reformat untouched files just for this.

## Commits

Every commit message must contain its branch name as a tag — `[#OCD-1234]` for branch `OCD-1234` — **exactly once**. This is a regulatory and policy requirement: a missing tag is a defect, and so is a second copy. `release:` commits are the one exemption; they are version deploys rather than ticket work.

Almost every commit is a single subject line plus the tag and nothing else. That is the house style — it describes over 95% of the history — so write that unless you have a reason not to:

```
fix: bail out of downloads when the session cannot be renewed

[#OCD-1234]
```

Add a body only when the reason for the change is not evident from the subject. When you do, the tag goes on its own line at the end of the body, before any git trailers (`Co-Authored-By:`, `Signed-off-by:`), since tooling only recognises trailers as the final block of a message.

### Subject prefixes

- `feat`, `fix`, `refactor`, `ui` — the bulk of the work. `ui` is for presentation-only changes.
- `<type>-flag` (`feat-flag`, `ui-flag`, `fix-flag`) — work behind a feature flag. Note the order: a lone `flag-feat` exists in the history and is not the pattern to copy.
- `build`, `ci`, `style`, `perf`, `chore` — tooling, formatting and housekeeping.
- `docs` — documentation only, with no change to the code or the build. This covers edits to `CLAUDE.md` and other guidance files, which are usually `docs` commits.
- `release` — version deploys. Exempt from the tag requirement, as above.
- `wip` — appears in the history but says nothing useful; avoid it.

Append `!` — `feat!:`, `ui!:`, `fix-flag!:` — when the change is user-visible and should be picked up for release notes. It does not carry the conventional-commits "breaking change" meaning here.

The `!` also decides capitalization of the text after the prefix:

- **Without `!`**, lowercase it: `fix: bail out of downloads when the session cannot be renewed`.
- **With `!`**, capitalize the first word, since the subject is read as a release-notes line: `fix!: Show every ungrouped relied upon software item`.

### Which mechanism supplies the tag

Three things can put the tag there, and only one should:

1. **A `prepare-commit-msg` hook**, which inserts `[#<branch>]` immediately after the subject line rather than at the end of the body.
2. **These instructions**, when the message is drafted by an agent reading this file.
3. **Typing it**, when writing the message by hand.

Know which one is live in your clone before you rely on it. If the hook fires *and* the message already carries a tag, the commit ends up with two; if it does not fire and nobody wrote one, the commit ends up with none. Check with:

```
git hook run prepare-commit-msg -- <throwaway file containing a test message>
```

If a tag appears, the hook owns it — leave it out of the message you write. If nothing appears, you own it.

Do not assume the hook is the one doing it. It has three known gaps:

- **It may not run at all.** The hooks have shipped as MSYS-style symlinks in `.git/hooks` pointing into a sibling `chpl-documentation` checkout. Git Bash follows those, but native `git.exe` cannot execute through them, so on Windows they fail with `cannot spawn .git/hooks/pre-commit: No such file or directory` — or silently never fire. The fix is a directory of real (non-symlink) hook files plus `git config core.hooksPath <dir>`; a relative path there resolves from the repo root, so it works from any subdirectory.
- **It never runs for commits made outside a local clone.** Anything committed through the GitHub web UI — an inline file edit, a suggested-change accepted on a PR — bypasses local hooks entirely, so the tag has to be typed. There are untagged commits in the history from exactly this route.
- **It skips some commits by design.** It bails on any message containing the word "merge" (case-insensitive, anywhere in the message, not just the subject) and on any branch whose name contains "rebas".

## Pull requests

Unless directed otherwise, write PR descriptions as **GitHub-flavored Markdown**, ready to paste into the GitHub PR body.

PR titles follow `OCD-1234: short description` — the ticket, a colon, then a brief phrase. This differs from the commit subject convention above; don't reuse the `type:` prefix form in a PR title.

For the body: a short summary of the change and its motivation, then the per-file or per-area detail, then anything the reviewer needs to know (collateral risk, follow-ups in other repos, deliberate deviations from the ticket). Use task lists (`- [ ]`) for reviewer or release checklists, tables where they genuinely help, and fenced code blocks for diffs or commands. Link issues and PRs by `#number`, and reference code as `path/to/file.jsx:42`.

Keep it proportional: a one-file refactor does not need a six-section description.

## Test cases

Test case documents are written for the **manual testing team**. Write their steps against the environments described under "Testing environments" above.

### Header table

Every test case document opens with this table, before any other content. It has two columns: the heading on the left and its value on the right.

```markdown
| | |
|---|---|
| User Story in JIRA | OCD-1234 |
| Repository | chpl-website |
| Change type | Disable change request save while the edit form has errors |
| TC Written by | Claude (AI draft) / |
| TC Reviewed by | |
| AQA Developer | |
| Feature Developer | Full Name |
| TC Executed by | |
| Pre-release test by | |
```

Fill in these rows when drafting, and leave the rest blank for people to complete later:

- **User Story in JIRA**: the current branch name (`git branch --show-current`).
- **Repository**: the repository the test cases are written for, e.g. `chpl-website` for changes to the CHPL website. Use the project's name, not the owner of whichever fork the remotes point at. For a combined document (see "Cross-repo features" below), list every repository with commits on the branch, comma-separated, in the order `chpl-website, chpl-api, chpl-data-model`.
- **Change type**: one line summing up the branch's commits, phrased like the description half of a PR title (see "Pull requests"). Leave out the ticket; it's already in the first row.
- **TC Written by**: `Claude (AI draft) /`. Keep the trailing `/`; the human reviewer adds their name after it.
- **Feature Developer**: the full name of every human who authored commits on the branch, comma-separated. Claude `Co-Authored-By:` trailers don't count. If an author is recorded under a username rather than a full name, ask.

"The branch's commits", for both Change type and Feature Developer, means the non-merge commits since the branch left `staging`: `git log staging..HEAD --no-merges`.

### Content

- Include only manual checks. Leave out anything automated, such as `yarn test`, `yarn lint`, `yarn build`, or bundle and grep checks: the build process runs those, so the testers never do. Report automated results in the PR description's testing section instead.
- Number the sections from 1, starting with the first manual check. The header table is not numbered.

### Test step tables

Every table of test steps, in every section, has these eight columns in this order:

```markdown
| ID | Role(s) | Test Case Description | Test Steps | Test Data / Notes | Expected Result | Test Result | Comments |
|---|---|---|---|---|---|---|---|
```

Fill in the first six with your best guess, and leave the last two (Test Result, Comments) empty for the testers.

- **ID**: `<section>.<row>`, e.g. `3.2`. Other rows and sections may refer to a row by its ID.
- **Role(s)**: who runs the row, using the CHPL role names `ROLE_ADMIN`, `ROLE_ONC`, `ROLE_ACB` and `ROLE_DEVELOPER`, plus `Anonymous` for logged out, `Any logged-in` and `Any`. Comma-separate several. The role goes here, not in a section's introduction or in the steps.
- **Test Case Description**: a short phrase saying what the row verifies.
- **Test Steps**: the actions only, as a numbered list with one step per line. Table cells can't hold real line breaks, so separate the steps with `<br>`: `1. Open #/search<br>2. Click **Compare** on three listings`.
- **Test Data / Notes**: addresses, the listings, accounts or flag states the row needs, which earlier row it continues from, and comparisons against STG ("on STG this still shows the earlier list").
- **Expected Result**: what the tester should see, as an unnumbered `•` list separated by `<br>`, each item naming the step it applies to: `• Step 2: the widget opens listing all three<br>• Step 3: the compare page opens`.

A section can keep a short introduction above its table for shared, non-role setup, such as "Have listings in both widgets."

### Cross-repo features

When a feature's branch has commits in more than one of `chpl-website`, `chpl-api` and `chpl-data-model`, write one combined test case document for the whole feature, not one per repository. Its Change type and Feature Developer rows cover the branch's commits in every repository.

Test each behaviour once:

- Test through the website whatever the website can do; that also exercises the API behind it.
- Use Postman rows for API behaviour the website can't reach: validations that the website's form validation or controls stop it from sending, and endpoints, fields or roles the website doesn't use. Give the method and path in Test Steps, the headers and request body in Test Data / Notes, and the status code and error text in Expected Result. Never put an API key, token or password in the document.
- Test data-model changes through the website or API features that use the data. Add a data-model section only for a visible outcome nothing else covers, such as migrated data.

Organize the sections by behaviour, not by repository, and group the Postman rows in their own section.
