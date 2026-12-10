# Loading skeletons

Every page that waits on data, public or behind a login, shows a skeleton in its own shape while it waits, never a blank area, a bare spinner or an empty state such as "No results". This guide covers the rules, the shared pieces and how to add a skeleton for a new page or feature.

## The rules

1. **The skeleton has the shape of the page it stands in for.** Lay out its shapes where the real content goes: the same columns, cards, rows, field widths and padding. Someone watching the page load should see the content fill in, and nothing should jump or move when it does. **Each result has the shape of the result that loads,** never one solid block: its title line, its rows of label and value shapes, and its action buttons, matching the real `ChplSearchResultCard`'s `fieldGroups` and `actions`. `ChplLoadingCards` does this for a results page. `ChplCmsLookupLoading` in `cms-lookup.jsx` and `ChplReportsLoading` in `reports.jsx` are examples of results drawn inside another card.
2. **A card is drawn as a skeleton card.** Wherever the real page has a `Card`, the skeleton has a `ChplSkeletonCard`. That is the real card's rounded shape, filled in the theme's divider colour and pulsing like a standard MUI `Skeleton`, so it can't be mistaken for a loaded card. Its look is set in one place, `styles.fill` in `chpl-skeleton-card.jsx`. A skeleton card can sit inside a real card that doesn't wait on data, such as the ONC-ACB and ONC-ATL table inside its section card on CHPL Overview. When a card's header is static text, the card itself is real (rule 3): render the real `Card` and `CardHeader`, and inside it draw the result count and controls as shapes, and each result as an outlined card of shapes (rule 1), as `ChplReportsLoading` in `reports.jsx` does. Otherwise, never put loose skeleton shapes directly inside a real `Card`, `Paper` or other real container. The page's own backgrounds are different: they stay as they are. These are the white band behind a `ChplPageHeader` and the landing page's dark background. Without them the page would change colour when it arrives. On the landing page, the search bar, announcement and cards are each a solid rounded `Skeleton` of the real one's size, with no shapes inside. This is a deliberate exception to rule 1, and to rule 3 for the landing page's fixed text: the landing page keeps its solid blocks. Don't copy it to other pages.
3. **The page's structure is real from the start, and only what waits on data is a skeleton.** The header, headings, static text and cards that don't depend on data render as soon as the page opens. Each part that waits on data appears whole or not at all: don't render its own real headings, chips or buttons around a partial skeleton. A header is only a skeleton when its text is data, such as a listing's or developer's name. **A card title that is fixed text always renders real,** such as "Currently Scheduled Reports" and "Types of Reports" on Scheduled Reports: render the real `CardHeader`, and draw shapes only for the card's contents. **The field labels inside a result card stay shapes,** although they're fixed text: each result is drawn whole as shapes (rule 1), since real labels scattered between the shapes would make the skeleton hard to read. On CHPL Overview, for example, every section is real and only the announcements and the ONC-ACB and ONC-ATL table are skeletons.
4. **Content that doesn't wait on data stays real.** A search form the user types into, or a dialog they opened, isn't loading. Only the part that waits gets a skeleton. On CMS ID Reverse Lookup, for example, the lookup form stays real and only the results card is a skeleton.
5. **The first load gets a skeleton, and a refresh doesn't.** Once real content is on screen, keep it there while it refreshes and show the existing spinner overlay or disabled state. Swapping it for a skeleton would make it flash. On a results page, a new sort, page or filter is a refresh: wrap the results in `ChplResultsUpdating`, which dims them and announces the update, and pass the same flag to `ChplSortControls`, which shows a spinner when the update is a re-sort. Get the flag from `useResultsUpdating({ isFetching, isPreviousData, sortKey })`, passing a query with `keepPreviousData` and a `sortKey` that changes with the sort. It's true while old results wait for new ones, which a background refetch doesn't trigger, and for a moment after every change of sort. That moment is what shows a sort answered from the cache, such as flipping back to the direction just shown, where the cards would otherwise swap with no sign they moved.
6. **Screen readers hear one status, not the shapes.** The skeleton's outer element has `role="status"` and `aria-live="polite"`, with a visually hidden label such as "Loading developer". Every shape sits inside `aria-hidden="true"`. When the skeleton holds real text, such as static card titles, put `role="status"` on the hidden label alone, so screen readers don't read the real text as part of the status, as `ChplReportsLoading` does.

## Shared pieces

All of these are exported from `components/util`.

| Component | Use it for |
|---|---|
| `ChplSkeletonCard` | The container for a card's skeleton: the card's shape, filled like a standard `Skeleton`. Wraps any shapes and takes `sx` for the real card's width or margins. For borders and dividers inside a skeleton, use `palette.skeletonBorder`; `palette.skeleton` is the theme's Skeleton fill. |
| `ChplLoadingPage` | A whole page: a `ChplPageHeader`-shaped title over a `ChplPageBody`. Pass `children` for the page's own layout. `favorite` and `actions` add the header's star and buttons, and `subtitle` the lines of its description. |
| `ChplLoadingSection` | One card of text, a form or a table, framed by a `ChplSkeletonCard`. Set `title={false}` when it fills an area that's already open, such as a dialog. |
| `ChplLoadingCards` | Results pages built from `ChplSearchResultCard`. Describe the page's own card with `title`, `fieldGroups`, `actions` and `controls` (see below). |
| `ChplLoadingTable` | A table of shapes. It's framed by default; set `framed={false}` when it's inside another skeleton card. |
| `ChplPowerBiReport` | A PowerBI report's iframe, held behind a skeleton card until it loads. Set `announce={false}` when the page has one status for several reports. |
| `ChplResultsUpdating` | Not a skeleton: results already on screen while a new sort, page or filter loads (rule 5). |

### Describing a results card

`ChplLoadingCards` mirrors `ChplSearchResultCard`, so pass it the same shape the page's cards have:

```jsx
// Developer, Product, Version | CHPL ID, Certification Date, Status | Decertification Date
<ChplLoadingCards fieldGroups={[3, 3, 1]} />

// A titled card with no buttons, and only a sort control beside the result count
<ChplLoadingCards title fieldGroups={[2]} actions={0} controls={1} />

// Fields that need their own width or height: pass the real field's style.flex
// and the number of lines its value usually takes
<ChplLoadingCards fieldGroups={[3, 3, [{ flex: '1 1 100%', lines: 3 }, { flex: '1 1 100%' }]]} />
```

- **`fieldGroups`:** one entry per row of the card's `fieldGroups`. Rows from the third on get the divider the real card has.
- **`actions`:** the number of buttons in the card's actions column. Use `0` for none.
- **`controls`:** the number of controls beside the result count, such as sort and download.
- **Columns that line up:** `ChplSearchResultCard` shares a row's spare width among the fields in it, so a row with fewer fields starts its second column in a different place. To keep columns aligned between rows, give the shorter row's last field a `flex` that spans the columns above it (their bases plus the 14px gaps between them) with the same grow as the first column, as the CMS ID field does in `cms-lookup.jsx` (`'2 1 414px'`). Give the skeleton's field the same `flex`, so nothing moves when the result loads.

If the shape depends on a flag or a role, work it out on the page and pass the result, as `real-world-testing-view.jsx` and `svap-view.jsx` do.

### Filters

`ChplFilterSearchBar` and `ChplFilterChips` show their own skeletons while the `FilterProvider`'s `isLoading` is true, so a search page only needs `ChplLoadingCards` for its results. They can only do that if the page tells them: **every `FilterProvider` whose filter options come from a query passes `isLoading`**, from those queries' first load (`isInitialLoading` if one can be disabled). Without it, the search bar and chips render real and empty, then fill in late.

## Inline loaders stay as they are

A skeleton stands in for content that's arriving. It doesn't replace a loader that reports an action in progress: a spinner on a save or Validate button, a per-row status such as an upload still processing, a progress circle, or a small count that's being worked out. Leave those as they are.

## Adding a skeleton to a page

1. **Define the skeleton in the page's own file**, as `ChplXLoading` just above the page component. It goes above, not below, because the lint rules don't allow using a function before it's defined. Name its styles `loadingStyles`, so they don't clash with the page's `styles`. `ChplOverviewAnnouncementsLoading` in `pages/resources/overview/overview.jsx` is an example. Build it from the shared pieces, copying the real page's layout styles: grid columns, gaps, padding and widths. When the real page puts a `Card` somewhere, put a `ChplSkeletonCard` there. If a skeleton is too large to sit comfortably in its page's file, an `x-loading.jsx` next to the page is fine, as the developer and listing pages have.
2. **Size it from what you already know.** If the number of items is known before the data arrives, draw that many. The compare page takes its product count from the URL, and the CMS widget draws one chip per selected product. Otherwise use a typical count.
3. **Render it in place of the part that waits**, inside the real page, rather than returning it early in place of the whole page (rule 3):

   ```jsx
   { isLoading && <ChplOverviewAnnouncementsLoading /> }
   { !isLoading && ( ...the announcements... ) }
   ```

   An early return is only right when everything the container renders waits on data, such as a single data card.

4. **Write tests**, a `*.test.jsx` covering both sides: the skeleton shows while loading (find it by `role="status"`), and the real content shows once the data arrives. Also cover any empty or error state the skeleton now has to get out of the way of.

### Choosing what to wait on

The project is on react-query v4. Four things there decide what to wait on:

- **Disabled queries:** `isLoading` stays `true` for as long as a query is disabled. If a query can be disabled (`enabled: !!hash`, `enabled: listings.length > 0`), gate on `isInitialLoading` instead, or the skeleton never goes away. See `manage-subscription.jsx`.
- **`isLoading` versus `isFetching`:** `isLoading` means there's no data yet, which is when the skeleton shows. `isFetching` is also true during a refresh, which is when the existing spinner shows (rule 5). A new query key, such as a different set of selected products, has no data, so it's a first load again.
- **Loading in a queue:** if items load one after another, and a failure stops the queue, don't hold the skeleton for the whole queue. Show it until the first item arrives, as the compare page does.
- **Mutations on page load:** for a request sent as the page opens, such as unsubscribing or confirming an API key, show the skeleton until it answers, not a blank page or a half-filled one. Track whether it has answered (set a flag in both `onSuccess` and `onError`) rather than checking for a field in the result, which might be missing.
- **Third-party widgets that load their own data:** render the widget hidden behind its skeleton until it reports that it's done, and set a timeout so a failure still shows the widget's own error. Swagger UI on the API page does this with `onComplete`. PowerBI reports are cross-origin, so `ChplPowerBiReport` can only wait for the iframe's load; PowerBI's own spinner takes over from there.

While a page's code downloads, the content area shows the shared spinner from `AppRoot`'s `Suspense` boundary. Skeletons cover waiting for data, not for code.

## Pages with skeletons

| Page | Skeleton |
|---|---|
| Search and each shortcut page (`pages/search/*`) | `ChplLoadingCards` with the page's own `fieldGroups`, `actions` and `controls` |
| Landing page | `ChplLandingPageLoading` in `landing-page.jsx`, the whole page as solid blocks until the announcements arrive, a deliberate exception to rules 1 and 3 (see rule 2) |
| Developers list | `ChplLoadingCards fieldGroups={[3]} actions={0}` |
| Developer | `developer-loading.jsx` |
| Listing | `listing-loading.jsx` |
| Compare | `ChplCompareLoading` in `compare.jsx`, one column per product in the URL |
| Charts | `ChplChartsMenuLoading` and `ChplChartsTilesLoading` in `charts.jsx`, for the report menu and tiles; an open report is a `ChplPowerBiReport` |
| CHPL Overview | `ChplOverviewAnnouncementsLoading` and a `ChplLoadingTable` in `overview.jsx`, for the announcements and the ONC-ACB and ONC-ATL table |
| CMS ID Reverse Lookup | `ChplCmsLookupLoading` in `cms-lookup.jsx`, for the results card only |
| My Subscriptions | `ChplManageSubscriptionLoading` in `manage-subscription.jsx` |
| Confirm Your Subscription | `ChplConfirmSubscriptionLoading` in `confirm-subscription.jsx` |
| Unsubscribe | `ChplUnsubscribeAllLoading` in `unsubscribe-all.jsx`, until the unsubscribe request answers |
| API key confirmation | `ChplApiKeyConfirmLoading` in `components/api-key/api-key-confirm.jsx`, until the confirmation answers |
| CHPL API | `ChplApiSwaggerLoading` in `api.jsx`, until Swagger UI has the definition |
| CMS ID Creator widget | `ChplCmsDisplayLoading` in `cms-display.jsx`, the whole widget |

### Pages behind a login

| Page | Skeleton |
|---|---|
| System Maintenance sub-pages | `ChplSystemMaintenanceLoading` in `components/system-maintenance/system-maintenance-loading.jsx`, shared by every sub-page and sized to its cards. System jobs have `ChplSystemJobsLoading` in `system-jobs.jsx` |
| Change requests | `ChplLoadingCards` shaped by role in `change-requests-view.jsx`; one request has `ChplChangeRequestLoading` in `change-request.jsx` |
| Activity and Questionable Activity | `ChplLoadingCards` shaped to their cards |
| Complaints | `ChplLoadingCards` shaped by role; the edit form has `ChplComplaintEditLoading` |
| Users, and the users card on ONC-ACB and developer pages | `ChplUsersViewLoading` in `components/user/users-view.jsx` |
| ONC-ACBs and ONC-ATLs | `ChplOncOrganizationsLoading` in `onc-organizations.jsx`, shaped by role |
| Surveillance Reporting | `ChplSurveillanceReportingLoading` in `reporting.jsx`; one ONC-ACB's report has `ChplReportLoading` in `report.jsx` |
| Confirm Listings | `ChplConfirmListingsLoading` in `confirm-listings.jsx` |
| Confirm a listing | `ChplConfirmLoading` in `confirm.jsx`; each step has `ChplConfirmStepLoading` in `components/listing/confirm/confirm-step-loading.jsx` |
| Scheduled Reports | `ChplReportsLoading` in `reports.jsx`, both cards together, with their real headers and report-shaped results |
| Compliance Dashboard | a skeleton card in each real report card while the report list loads, then each report's `ChplPowerBiReport` |
| Listing edit, and its surveillance, requirement and non-conformity edits | form-shaped skeletons in each component |
| Join developers | `ChplJoinDevelopersLoading` in `developer-join.jsx` |

Login, registration, download, forgot password and not-found don't wait on data, so they have no skeleton. Neither do Upload, CMS, Surveillance Activity Reporting, the System Maintenance home card or the compare widget, which reads its products from local storage.
