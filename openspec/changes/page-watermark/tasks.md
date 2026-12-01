# Tasks: page watermark

- [x] 1.1 Proposal, design, workplace-layout delta.
- [x] 2.1 `LayoutOptionValues::PAGE_WATERMARK_KEY` (values `1`/`0`, default `0`), `resolved()['pageWatermark']`.
- [x] 2.2 `LayoutStylesheets`: `page-watermark` while on, in either layout.
- [x] 2.3 `css/page-watermark.css`: the mark behind the content, dark and print rules.
- [x] 2.4 kvk: `layout.page_watermark` and the tokens in its override file.
- [x] 3.1 PHPUnit (layout option tests), goldens re-recorded; stylelint, eslint, vitest.
- [ ] 3.2 compdiff on the KvK demo (kvk boards unchanged or better; zuiddrecht unchanged: it does not load the sheet).
