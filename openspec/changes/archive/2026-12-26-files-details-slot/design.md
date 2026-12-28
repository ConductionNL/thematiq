# Design: Files details slot

## Decisions
- **Data, not code.** The components live in token-sets.json like the `login` and `not_found` blocks; the PHP and the script know two generic types and no set. A new house style gets a note or a chip without a code change.
- **A plain script, not a Vue mount.** The decision named a small Vue mount; the slot draws two static elements, and every other page script of this app (environment marker, not-found page, login copy) is a plain script reading initial state. A Vue bundle would add a build step and a second Vue instance next to Files' own for no gain. The script writes text only, never markup.
- **One observer.** Nextcloud redraws the sidebar when another file opens or a tab switches. One `MutationObserver` on the body, batched to one redraw per tick, redraws the slot; the drawing is idempotent (a chip carries a key, a note sits last in its tab), so its own insertions settle at once.
- **Where it loads.** Only on a Files page (`TemplateResponse::getApp() === 'files'`) whose context is themed, and only when the resolved set lists a component. Every other theme and every other page is untouched.
- **Placement.** The board puts the note between the public link and "Andere delingen"; the slot puts it at the end of the tab, the only place that does not depend on the sharing app's inner markup. The chip goes right after the file name in the header, where the board shows the product.
- **The tab id** is the id Nextcloud gives the tab's panel (`#tab-<id>`, `sharing` for Sharing). An id outside `[a-z0-9_-]` is dropped.

## Not verified here
The selectors (`#app-sidebar-vue`, `.app-sidebar-header__mainname`, `#tab-sharing`) follow @nextcloud/vue's NcAppSidebar; cloud workers have no Docker, so a render on the Office EU demo (:8820, Nextcloud 34.0.6) is the coordinator's check.
