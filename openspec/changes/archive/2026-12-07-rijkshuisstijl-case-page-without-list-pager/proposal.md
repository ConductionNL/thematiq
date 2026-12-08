# The case page without the list pager in the Rijkshuisstijl set

## Why
Board `rijkshuisstijl/DqNota` draws the case page head as breadcrumb, card, title and the route's
buttons; it draws no pager for the list the case was opened from. On the ministry demo (workspace-demo
run 47505260067) nextcloud-vue's `CnDetailPage` list pager shows beside the header buttons as two
empty 40px outlined squares around "3 van 4": the chevrons do not paint in this set. The ministry
movie films this page.

## What changes
- `css/token-overrides/rijkshuisstijl.css` section 13: `.cn-detail-page__list-nav` is not drawn on a
  case page in this set, as the board.
- Only the rijkshuisstijl set loads the file: KvK, Zuiddrecht, La Frankendesk and the default keep
  the pager. nextcloud-vue and dossiq do not change; the keyboard and address-bar ways back to the
  list stay.
