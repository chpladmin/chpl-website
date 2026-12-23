# Loading skeletons

Every page that waits on data, public or behind a login, shows a skeleton in its own shape while it waits, never a blank area, a bare spinner or an empty state such as "No results". This guide covers the rules, the shared pieces and how to add a skeleton for a new page or feature.

## The rules

1. **The skeleton has the shape of the page it stands in for.** Lay out its shapes where the real content goes: the same columns, cards, rows, field widths and padding. Someone watching the page load should see the content fill in, and nothing should jump or move when it does. **Each result has the shape of the result that loads,** never one solid block: its title line, its rows of label and value shapes, and its action buttons, matching the real `ChplSearchResultCard`'s `fieldGroups` and `actions`. `ChplLoadingCards` does this for a results page. `ChplCmsLookupLoading` in `cms-lookup.jsx` and `ChplReportsLoading` in `reports.jsx` are examples of results drawn inside another card.
2. **A card is drawn as a skeleton card.** Wherever the real page has a `Card`, the skeleton has a `ChplSkeletonCard`. That is the real card's rounded shape, filled in the theme's divider colour and pulsing like a standard MUI `Skeleton`, so it can't be mistaken for a loaded card. Its look is set in one place, `styles.fill` in `chpl-skeleton-card.jsx`. A skeleton card can sit inside a real card that doesn't wait on data, such as the ONC-ACB and ONC-ATL table inside its section card on CHPL Overview. When a card holds fixed text, such as a static header or fixed field labels, the card itself is real (rule 3). Render the real `Card` and its header, with shapes for anything in the header that is data, such as a developer's name. Inside it, draw shapes for what waits on data: a list's result count, controls and results, each result as an outlined card of shapes (rule 1), as `ChplReportsLoading` in `reports.jsx` does, or the values beside a details card's real labels, as `ChplListingInformationLoading` in `listing-information.jsx` and `ChplChangeRequestLoading` in `change-request.jsx` do. Otherwise, never put loose skeleton shapes directly inside a real `Card`, `Paper` or other real container. The page's own backgrounds are different: they stay as they are. These are the white band behind a `ChplPageHeader` and the landing page's dark background. Without them the page would change colour when it arrives. On the landing page, the search bar, announcement and cards are each a solid rounded `Skeleton` of the real one's size, with no shapes inside. This is a deliberate exception to rule 1, and to rule 3 for the landing page's fixed text: the landing page keeps its solid blocks. Don't copy it to other pages.
3. **The page's structure is real from the start, and only what waits on data is a skeleton.** The header, headings, static text and cards that don't depend on data render as soon as the page opens. Each part that waits on data appears whole or not at all: don't render its own real headings, chips or buttons around a partial skeleton. A header is only a skeleton when its text is data, such as a listing's or developer's name. **A card title that is fixed text always renders real,** such as "Currently Scheduled Reports" and "Types of Reports" on Scheduled Reports: render the real `CardHeader`, and draw shapes only for the card's contents. **The field labels inside a result card stay shapes,** although they're fixed text: each result is drawn whole as shapes (rule 1), since real labels scattered between the shapes would make the skeleton hard to read. **The field labels in a details card render real,** with shapes for their values, since the card shows one item, such as the Developer card on a listing. **A label whose wording depends on the data is a shape,** such as "Associated ONC-ACB" or "ONC-ACBs". **A control with fixed text renders real but disabled** until the data arrives, such as the listing's Subscribe button and email field or the CMS ID Creator's buttons. A switch shows its saved value when the skeleton knows it, as on the complaint form. A control that works without the data, such as the CMS ID Creator's close button, stays usable, except inside `ChplLoadingPage`, where nothing may take focus. On CHPL Overview, for example, every section is real and only the announcements and the ONC-ACB and ONC-ATL table are skeletons.
4. **Content that doesn't wait on data stays real.** A search form the user types into, or a dialog they opened, isn't loading. Only the part that waits gets a skeleton. On CMS ID Reverse Lookup, for example, the lookup form stays real and only the results card is a skeleton.
5. **The first load gets a skeleton, and a refresh doesn't.** Once real content is on screen, keep it there while it refreshes and show the existing spinner overlay or disabled state. Swapping it for a skeleton would make it flash. On a results page, a new sort, page or filter is a refresh: wrap the results in `ChplResultsUpdating`, which dims them and announces the update, and pass the same flag to `ChplSortControls`, which shows a spinner when the update is a re-sort. Get the flag from `useResultsUpdating({ isFetching, isPreviousData, sortKey })`, passing a query with `keepPreviousData` and a `sortKey` that changes with the sort. It's true while old results wait for new ones, which a background refetch doesn't trigger, and for a moment after every change of sort. That moment is what shows a sort answered from the cache, such as flipping back to the direction just shown, where the cards would otherwise swap with no sign they moved.
6. **Screen readers hear one status, not the shapes.** The skeleton's outer element has `role="status"` and `aria-live="polite"`, with a visually hidden label such as "Loading developer". Every shape sits inside `aria-hidden="true"`. When the skeleton holds real text, such as static card titles, put `role="status"` on the hidden label alone, so screen readers don't read the real text as part of the status, as `ChplReportsLoading` does.

## Shared pieces

All of these are exported from `components/util`, except where a row says otherwise.

| Component | Use it for |
|---|---|
| `ChplSkeletonCard` | The container for a card's skeleton: the card's shape, filled like a standard `Skeleton`. Wraps any shapes and takes `sx` for the real card's width or margins. For borders and dividers inside a skeleton, use `palette.skeletonBorder`; `palette.skeleton` is the theme's Skeleton fill. |
| `ChplLoadingPage` | A whole page: a `ChplPageHeader`-shaped title over a `ChplPageBody`. Pass `children` for the page's own layout. `favorite` and `actions` add the header's star and buttons, and `subtitle` the lines of its description. It hides its body from assistive technology, so nothing in `children` may take keyboard focus: render links as text and controls disabled, as the developer page does. |
| `ChplLoadingSection` | One card of text, a form or a table. Pass the card's fixed title as `title="…"`, and it renders the real card and header with shapes inside. `title` (true) draws the whole card as a `ChplSkeletonCard`, for a title that's data, and `title={false}` fills an area that's already open, such as a dialog. Pass `fields` (the form's labels) or `headers` (the table's column names) to show them as real text. |
| `ChplLoadingCards` | Results pages built from `ChplSearchResultCard`. Describe the page's own card with `title`, `fieldGroups`, `actions` and `controls` (see below). Set `announce={false}` inside a skeleton that already has a status. |
| `ChplLoadingTable` | A table of shapes. Pass `headers` (the column names) to show the real header row, framed in the real table's `Paper`. Without them the header row is shapes too, framed in a `ChplSkeletonCard`. Set `framed={false}` when it's inside another card. Pass `cellVariants` to draw a column as `icon` (circle), `button`, `checkbox` or `twoLines` shapes in place of a line of text. |
| `ChplPowerBiReport` | A PowerBI report's iframe, held behind a skeleton card until it loads. Set `announce={false}` when the page has one status for several reports. |
| `ChplSkeletonGate` | Shows a skeleton while `isLoading` is true, then the content. Pass the content as a function when it reads data that doesn't exist until loading finishes. |
| `ChplActionBarLoading` | An edit form's action bar, exported from `components/action-bar`: the real bar with `buttons` shapes, plus `messageToggles` for the closed error and warning toggles. Skeletons assume there are no messages, so they never draw the messages panel open. |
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

`ChplFilterSearchBar`, `ChplFilterChips` and the `ChplFilterLayout` sidebar show their own skeletons while the `FilterProvider`'s `isLoading` is true, so a search page only needs `ChplLoadingCards` for its results. The chips keep their real "Filters Applied:" card, and on mobile the sidebar keeps its real "Filters Applied" toggle, with a shape for its count. A skeleton drawn before the `FilterProvider` mounts can use the same sidebar through `ChplFilterSidebarLoading` in `filter-layout.jsx`, as the System Maintenance skeleton does. It can use the same search bar through `ChplFilterSearchBarLoading` in `filter-search-bar.jsx`, as the developer page's Products and Change Requests cards do. They can only do that if the page tells them: **every `FilterProvider` whose filter options come from a query passes `isLoading`**, from those queries' first load (`isInitialLoading` if one can be disabled). Without it, the search bar and chips render real and empty, then fill in late.

## Inline loaders stay as they are

A skeleton stands in for content that's arriving. It doesn't replace a loader that reports an action in progress: a spinner on a save or Validate button, a per-row status such as an upload still processing, a progress circle, or a small count that's being worked out. Leave those as they are.

## Parts with no skeleton

The ICS relationships diagram on the listing page (`ics-family.jsx`) draws nothing until its data arrives. The listing page's skeleton shows Certification History as for a listing without ICS relationships, so a skeleton for the diagram would stand in for content most listings never show.

## Adding a skeleton to a page

1. **Define the skeleton in the page's own file**, as `ChplXLoading` just above the page component. It goes above, not below, because the lint rules don't allow using a function before it's defined. Name its styles `loadingStyles`, so they don't clash with the page's `styles`. `ChplOverviewAnnouncementsLoading` in `pages/resources/overview/overview.jsx` is an example. Build it from the shared pieces, copying the real page's layout styles: grid columns, gaps, padding and widths. When the real page puts a `Card` somewhere, put a `ChplSkeletonCard` there. If a skeleton is too large to sit comfortably in its page's file, an `x-loading.jsx` next to the page is fine, as the developer and listing pages have.
2. **Size it from what you already know.** If the number of items is known before the data arrives, draw that many. The compare page takes its product count from the URL, and the CMS widget shows the real chip of each selected product. Otherwise use a typical count. In the same way, when the shape depends on an outcome the skeleton can't know yet, draw the most common one: the listing page assumes no ICS relationships, the developer page an active developer, API key confirmation a success, URL Checker a passing check, and My Subscriptions a user with subscriptions.
3. **Render it in place of the part that waits**, inside the real page, rather than returning it early in place of the whole page (rule 3):

   ```jsx
   <ChplSkeletonGate isLoading={isLoading} skeleton={<ChplOverviewAnnouncementsLoading />}>
     { () => ( ...the announcements... ) }
   </ChplSkeletonGate>
   ```

   Gate only the part that waits. When the whole body waits, put the gate inside `ChplPageBody` and keep the real `ChplPageHeader` outside it, as `reports.jsx` does. Wrap the whole page only when its header is data, such as a listing's or developer's name.

4. **Write tests**, a `*.test.jsx` covering both sides: the skeleton shows while loading (find it by `role="status"`), and the real content shows once the data arrives. Also cover any empty or error state the skeleton now has to get out of the way of.

### Choosing what to wait on

The project is on react-query v4. Four things there decide what to wait on:

- **Disabled queries:** `isLoading` stays `true` for as long as a query is disabled. If a query can be disabled (`enabled: !!hash`, `enabled: listings.length > 0`), gate on `isInitialLoading` instead, or the skeleton never goes away. See `manage-subscription.jsx`.
- **`isLoading` versus `isFetching`:** `isLoading` means there's no data yet, which is when the skeleton shows. `isFetching` is also true during a refresh, which is when the existing spinner shows (rule 5). A new query key, such as a different set of selected products, has no data, so it's a first load again.
- **Loading in a queue:** if items load one after another, and a failure stops the queue, don't hold the skeleton for the whole queue. Show it until the first item arrives, as the compare page does.
- **Mutations on page load:** for a request sent as the page opens, such as unsubscribing or confirming an API key, show the skeleton until it answers, not a blank page or a half-filled one. Track whether it has answered (set a flag in both `onSuccess` and `onError`) rather than checking for a field in the result, which might be missing.
- **Third-party widgets that load their own data:** render the widget hidden behind its skeleton until it reports that it's done, and set a timeout so a failure still shows the widget's own error. Swagger UI on the API page does this with `onComplete`. PowerBI reports are cross-origin, so `ChplPowerBiReport` can only wait for the iframe's load; PowerBI's own spinner takes over from there.

While a page's code downloads, the content area shows the shared spinner from `AppRoot`'s `Suspense` boundary. Skeletons cover waiting for data, not for code.

## Previewing skeletons

The skeleton preview is a design aid. It lets you show any page's skeleton on demand, so you can compare it with the loaded page.

### Turning it on

- **Locally:** run `yarn start --env skeletonPreview`. The dev server then serves an `env-config.js` that turns the preview on.
- **In the container:** set `SKELETON_PREVIEW=true`. The entrypoint writes it into `env-config.js`. Any other value, or no value, leaves the preview off.
- **In a deployed environment:** the deployment sets `SKELETON_PREVIEW`. It's off by default, and production never turns it on.

When the preview is off, every page loads as usual and the button doesn't appear.

### Using it

On a page with a skeleton, a button in the bottom-right corner shows the current mode. It moves up while the action bar is on screen. Each click moves to the next mode:

| Mode | What the page shows |
|---|---|
| Normal | The usual flow: the skeleton until the data arrives, then the content |
| On | The skeleton, even after the data has arrived |
| Overlay | The loaded content with its skeleton drawn over it at half opacity, so you can see anything that would move when the data arrives |

Every page opens in normal mode. A change of filters or sort on the same page keeps the current mode.

A page appears in the preview when one of its skeletons calls `useSkeletonPreview`. `ChplSkeletonGate`, `ChplPowerBiReport` and `FilterProvider` call it, and so do the API page and listing history, which hold their content on screen while they load. In overlay mode, the filter search bar and chips and the listing history stay real.

The mode applies to every skeleton on the page at once, so a gate around a whole page would hide the gates of any screen inside it. A gate whose page has other screens, such as the developer page's join, edit and split screens, passes `ignorePreview` while one of those screens is open, so that screen previews its own skeletons.

## Pages with skeletons

| Page | Skeleton |
|---|---|
| Search and each shortcut page (`pages/search/*`) | `ChplLoadingCards` with the page's own `fieldGroups`, `actions` and `controls` |
| Landing page | `ChplLandingPageLoading` in `landing-page.jsx`, the whole page as solid blocks until the announcements arrive, a deliberate exception to rules 1 and 3 (see rule 2) |
| Developers list | `ChplLoadingCards fieldGroups={[3]} actions={0}` |
| Developer | `developer-loading.jsx` |
| Listing | `listing-loading.jsx`. In an expanded criterion, the Code Sets value has `ChplCodeSetIndicatorLoading` in `code-set-indicator.jsx` while the code sets load, for anyone but ROLE_ADMIN, ROLE_ONC and ROLE_ACB, whose list of code sets comes from the listing and shows at once |
| Compare | `ChplCompareLoading` in `compare.jsx`: the real header (its product count from the URL), card and fixed row labels, with one column per product in the URL |
| Charts | `ChplChartsMenuLoading` and `ChplChartsTilesLoading` in `charts.jsx`, for the report menu and tiles; an open report is a `ChplPowerBiReport` |
| CHPL Overview | `ChplOverviewAnnouncementsLoading` and a `ChplLoadingTable` in `overview.jsx`, for the announcements and the ONC-ACB and ONC-ATL table |
| CMS ID Reverse Lookup | `ChplCmsLookupLoading` in `cms-lookup.jsx`, for the results card only |
| My Subscriptions | `ChplManageSubscriptionLoading` in `manage-subscription.jsx` |
| Confirm Your Subscription | `ChplConfirmSubscriptionLoading` in `confirm-subscription.jsx` |
| Unsubscribe | `ChplUnsubscribeAllLoading` in `unsubscribe-all.jsx`, until the unsubscribe request answers |
| API key confirmation | `ChplApiKeyConfirmLoading` in `components/api-key/api-key-confirm.jsx`, until the confirmation answers. It shows the real card and success text, with a shape for the key, since almost every confirmation succeeds |
| CHPL API | `ChplApiSwaggerLoading` in `api.jsx`, until Swagger UI has the definition |
| CMS ID Creator widget | `ChplCmsDisplayLoading` in `cms-display.jsx`: the real header with a working close button, the Validation and Product Selected labels, the selected products' chips and the buttons (both disabled), and the help, with shapes for the validation |

### Pages behind a login

| Page | Skeleton |
|---|---|
| System Maintenance sub-pages | `ChplSystemMaintenanceLoading` in `components/system-maintenance/system-maintenance-loading.jsx`, shared by every sub-page and sized to its cards. Each page passes its card's real `title` and `icon`. The results have the bordered header and cards with their buttons below the details, like the loaded page's `resultsHeaderSx`, `resultCardSx` and `actionsBelow`. System jobs have `ChplSystemJobsLoading` in `system-jobs.jsx`, with a real card for each of its lists (`ChplSystemMaintenanceCardLoading`). The subscriptions list draws its results with `ChplSystemMaintenanceResults` |
| Change requests | `ChplLoadingCards` shaped by role in `change-requests-view.jsx`; one request has `ChplChangeRequestLoading` in `change-request.jsx` |
| Activity and Questionable Activity | `ChplLoadingCards` shaped to their cards |
| Complaints | `ChplLoadingCards` shaped by role; the edit form has `ChplComplaintEditLoading`: the real title, section headings and switches (disabled, set to the complaint's values), shapes for the fields, and the action bar's button shapes |
| Users, and the users card on ONC-ACB and developer pages | `ChplUsersViewLoading` in `components/user/users-view.jsx` |
| ONC-ACBs and ONC-ATLs | `ChplOncOrganizationsLoading` in `onc-organizations.jsx`, shaped by role: ONC staff see the menu's rows with name shapes and greyed arrows beside the real maintenance card; anyone else sees `ChplOncOrganizationViewLoading` (`onc-organization-view.jsx`), the real organization card's labels with shapes for the name, History button and values, as for an active organization |
| Surveillance Reporting | `ChplSurveillanceReportingLoading` in `reporting.jsx`: the ONC-ACB menu's rows with shapes for the names and greyed arrows, beside the real introduction card; one ONC-ACB's report has `ChplReportLoading` in `report.jsx`: the real ONC-ACB name, Active Year dropdown (disabled), quarter titles and Annual Summary, with shapes for the quarters' date ranges and the buttons |
| Quarterly surveillance report, view and edit | `ChplQuarterListingsLoading` in `quarter-listings-loading.jsx`, inside the real "Listings with relevant surveillance" card, until the listings arrive; the surveillance data form has `ChplQuarterEditListingSurveillanceDataLoading` in `quarter-edit-listing-surveillance-data.jsx`: the real k1 switch (disabled, set to its value) and shapes for the fields |
| Confirm Listings | `ChplConfirmListingsLoading` in `confirm-listings.jsx`. Once the queue is on screen, each row's Status keeps a two-line shape until that listing's messages load, since its counts come from the messages, not the queue |
| Confirm a listing | `ChplConfirmLoading` in `confirm.jsx`; each step has `ChplConfirmStepLoading` in `components/listing/confirm/confirm-step-loading.jsx` |
| Scheduled Reports | `ChplReportsLoading` in `reports.jsx`, both cards together, with their real headers and report-shaped results. Each card is a `ChplSystemMaintenanceCardLoading` without an icon, holding `ChplSystemMaintenanceResults` with `actionsBeside`, since the report cards keep their actions beside the details |
| Compliance Dashboard | a skeleton card in each real report card while the report list loads, then each report's `ChplPowerBiReport` |
| Listing edit, and its surveillance, requirement and non-conformity edits | form-shaped skeletons in each component |
| Join developers | `ChplJoinDevelopersLoading` in `developer-join.jsx` |
| URL Checker | `ChplUrlCheckerLoading` in `url-checker-page.jsx`, for the results only, from Validate until the check answers: the real Results heading and cards with their labels, and shapes for the values, as for a check that passes. ROLE_ADMIN and ROLE_ONC also see the Assertions cards, as they do on the loaded page |

Login, registration, download, forgot password and not-found don't wait on data, so they have no skeleton. Neither do Upload, CMS, Surveillance Activity Reporting, the System Maintenance home card or the compare widget, which reads its products from local storage.
