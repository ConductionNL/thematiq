# Design: app-menu-pins-shared-bar

## Context

The pins live in `js/app-menu.js` (the pin bar, `pinBar(menu)`) and are stored per person by `POST /apps/thematiq/app-menu/pins` in the user value `thematiq` / `menu.pinned` (`AppMenuPins`). Gina's private branch built all of this on thematiq; the workers re-implement it from this design and the spec deltas. Nothing here may be copied from that branch.

## 1. The key of a tile that links to another program

`keyOf(tile)` today takes the segment after `/apps/` of the tile's `href`, else falls back to a position key. Change the fallback: when the address holds no app id, look up the Nextcloud navigation entry (`OCP.InitialState.loadState('core', 'apps')`, array or object) whose `href` equals the tile's `href` exactly and use its `id`. Only when neither matches does the old fallback apply.

Make one helper `navigationEntries()` that reads that state once (try/catch, array or `Object.values`) and use it from every place that reads it today (`navigationIds()`, `resolvePin()`), so there is one reader. The server side needs no change: `AppMenuKeys::known()` already accepts a navigation entry id.

## 2. Six pins and the full bar

The maximum is one number on both sides: `AppMenuPins::MAX = 6`, `AppMenuSettings::MAX_PINNED = 6`, `PINS_MAX = 6` in `js/app-menu.js`, `MAX_PINNED = 6` in `js/dialogs/menu-settings-dialog.js`. The OpenProject plugin uses 6 too (`LaunchpadMenu::MAX_TABS`).

The pin bar gets `full()` (`menu.pins.length >= PINS_MAX`) and `fullText()` (the existing `pinFull` label filled with `{max}`). While a menu entry is dragged over the bar:

- not pinned and room: the drop slot shows, the chip shows the app (as today);
- not pinned and the bar is full: no drop slot, the chip still shows the app and carries `fullText()` as its hint;
- already pinned: nothing, as today.

Alt+P on a full bar announces `fullText()` and pins nothing (as today, through `full()`).

## 3. Drag a pin along the bar

`bar.over(x, y)` (the whole header) replaces the narrower `inBar()` for pins. While a pin is dragged and the pointer is over the bar, `place(el, x)` moves the pin element in the DOM before the first other drawn pin (not `inert`) whose horizontal middle lies right of the pointer, or to the end. On release:

- `pointerup` over the bar: `reorder(key)`: read the drawn order of `a[data-thematiq-pin]`, rebuild `menu.pins` so pins that are not drawn (an app the person cannot see now) keep their own index and the drawn ones fill the other places in drawn order; when it changed, re-render, persist (the existing debounced save), and announce the existing `moved` label with `{app, place, total}`.
- `pointerup` off the bar: unpin, as today.
- `pointercancel`, or the element left its bar: re-render, nothing changes.

In RTL the comparison is the same (DOM order follows the visual order of the flex row).

## 4. The pins and the bar in OpenProject are the same

### Contract (shared with the OpenProject side)

The full contract is written by the OpenProject spec (agent S1) for both repos; this is the part thematiq relies on. It matches Gina's code on both sides.

- `GET /api/v3/thematiq_bar` answers `{"_type": "ThematiqBar", "apps": string[]|null, "known": string[], "name": string|null, "changedAt": string|null}`. App ids are Nextcloud app ids; OpenProject itself is `integration_openproject`. `apps: null` means the person never changed their bar there. `changedAt` (ISO 8601, microseconds) is an opaque version, compared only for equality.
- `POST /api/v3/thematiq_bar` with `{"apps": [...]}` and/or `{"name": "..."}` answers the same body. OpenProject drops ids not in `known`, keeps the first of duplicates, at most 6. A name is cleaned to one line of at most 255 characters; empty removes it; storing a name does not change `changedAt`.
- `401`/`403`: not signed in. `404`: this OpenProject has no shared bar (Launchpad is not its start page, or the plugin is not migrated). `400`: malformed body.
- OpenProject opens no connection to Nextcloud. thematiq is the only caller.

### Who calls, with what

`AppMenuSharedPins` (new service) calls the integration's own service by class name through the container, because `integration_openproject` may be absent: `OCA\OpenProject\Service\OpenProjectAPIService::request($userId, 'thematiq_bar', $params, $method)`, with `$params = ['body' => json_encode($change)]` for a POST. That uses the person's own OAuth token of the integration: no admin token, no technical user, no secret of thematiq's own. **Verify before building** that the installed integration version's `request()` sends `body` as the JSON request body for POST; if it does not, use the integration's documented way to send a JSON body and record it here.

`available($userId)`: `integration_openproject` is enabled for the user AND the user value `integration_openproject` / `user_name` is not empty (they connected their account).

### Stored state

User value `thematiq` / `menu.pinned_shared`, JSON `{"pins": string[], "version": string, "retry": int}`: what both sides last agreed on, and until when a page load leaves an unanswering OpenProject alone.

### sync($userId, $changed)

1. Not available, or (`$changed` false and `retry` in the future): return null.
2. GET. Any throwable, a non-array answer, or no `known` array: store `retry = now + 900` and return null.
3. Name (section 5).
4. The administrator does not leave `pinned` free (policy fixed or additive): return null. Pins under an administrator policy are not shared.
5. Wanted pins:
   - first time (no `pins` agreed): local pins first, then the bar's `apps`, unique, cut to 6; empty: return null;
   - local pins differ from the agreed ones: the local pins (Nextcloud wins when both changed);
   - `changedAt` equals the agreed version, or `apps` is null: return null;
   - else OpenProject's `apps`, with each local pin OpenProject cannot hold (not in `known`) put back at its old index while the total stays under 6.
6. Store the wanted pins through `AppMenuPins::save()` (which filters them to what the person can see) when they differ.
7. Send only a change made here: on the first sync with non-empty local pins, or when local pins differ from the agreed ones, POST `{"apps": stored ∩ known, in order}`. A bar that came in is never echoed back. When that POST fails, return what was stored without remembering, so the next call sends it again.
8. Fleet apps (section 6): when the answer has the key `offered` and the person's offered list differs from the one last sent (its hash in the agreed value), POST `{"offered": [...]}`. This runs whatever the pin policy is, because it fills the app menu, not the bar.
9. Remember `{pins: stored, version: changedAt of the last answer, offered: hash}` (no `retry`).
10. Return the stored pins when they differ from the local ones before, else null.

### Endpoints and the page

- `POST /apps/thematiq/app-menu/pins` (existing) runs `sync($uid, changed: true)` after saving and answers `{pins}`: the synced pins when the sync changed them, else what was stored.
- `POST /apps/thematiq/app-menu/pins/sync` (new, `#[NoAdminRequired]`, CSRF checked, no user id, 401 without a session) answers `{pins: string[]|null}` from `sync($uid)`.
- The `thematiq/app-menu` initial state gets `pinsShared: true` when `available()` holds.
- With `pinsShared`, the pin bar calls the sync endpoint once after drawing, on `visibilitychange` when the page becomes visible, and on `pageshow` with `persisted`. It skips the call while a save is pending or the page is hidden. It adopts an answer's `pins` only when they are a list, differ from the current pins, and the person made no change since the call started (a change counter). After a save with `pinsShared`, it adopts the save's answer the same way.

### Risks

- Shared API between two products: the field names and the 6 are a contract. The OpenProject spec and this one must change together.
- Clock skew does not matter: `changedAt` is never ordered.
- A dead OpenProject costs one failed call per 15 minutes per person, not one per page.
- Privacy: only the person's own bar and name are read or written, with their own token. Nothing is asked for anyone else.

## 5. The name in OpenProject

In `sync()`, after a usable GET and before the policy check (so it also runs when the administrator fixed the pins): when the answer has the key `name` (an older plugin without names has none and gets none), and the trimmed Nextcloud display name is not empty and its first 255 characters differ from `name`, POST `{"name": displayName}`. One way: nothing in Nextcloud changes.

## 6. The fleet apps in OpenProject's app menu

Ruben decided on 30 Dec 2026 that OpenProject's app menu shows whichever Conduction fleet apps Nextcloud offers the person, instead of a fixed entry per app (openproject-thematiq, change `launchpad-shell-integration`, field `offered` of `/api/v3/thematiq_bar`).

- The offered list is the person's own navigation entries (`INavigationManager::getAll('link')` for that user, so app restrictions and groups apply) whose app id is in the fleet list (`AppMenuKeys::FLEET`: openregister, dossiq, pipelinq and the other fleet app ids of `fleet-apps.json`, kept in one constant), in the order of the person's app menu: `{app: <id>, name: <the entry's name in the person's language>, path: <the entry's href without the host, starting with /apps/<id>>}`.
- Sent in `sync()` step 8 only when OpenProject's answer carries `offered` (an older plugin has none and gets none) and the list's hash differs from the agreed one. Never a full URL, never an app the person cannot open.
- One way: nothing OpenProject sends back changes Nextcloud's menu.

## Design canon

Gina's boards on the design system show the shared top bar and the app menu (screens/). There is no board of the Nextcloud bar with six pins or of the full-bar chip: the chip reuses the existing drag chip, with the full text as its hint line, like the "Drop to pin" hint.

- `screens/app-menu-open.png`: the Nextcloud app menu (board werkplek/AppMenu), where a drag to the bar starts.
- `screens/op-header-full.png`: the shared top bar in OpenProject (board openproject/OpHeader).
- `screens/op-global-menu.png`: the OpenProject app menu behind the nine blocks (board openproject/OpGlobalMenu).
