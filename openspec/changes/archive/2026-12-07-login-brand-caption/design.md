# Design: login brand caption

- **Where the words live.** A house style set (rijkshuisstijl) serves every ministry, so it carries the
  Rijk's words only. The ministry's name, tagline, figures and feature block are configuration of
  the demo: the administrator override `login_copy` already merges key by key over the set's block
  and already accepts `aside` and `grid`, so the demo needs no new mechanism.
- **Why a caption and not a logo with text.** The board draws the name as text beside the mark
  (the Rijksoverheid Logo component: image area plus caption). Text scales, translates and stays
  sharp; a logo file with the name in it would be one file per ministry and per language.
- **Layout.** The generic rule is a flex row so any set's logo and caption sit side by side; the
  Rijkshuisstijl replaces it with the Logo component's grid in its own layer, so nothing shared
  learns about a lint.
- **Default unchanged.** Without `brand_name`/`brand_tagline` nothing is drawn and no attribute is
  set, so kvk, zuiddrecht, frankendesk and every other set render as before.
