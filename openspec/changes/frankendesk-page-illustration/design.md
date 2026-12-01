## Design

### Why the generic option and not a frankendesk rule

`css/page-watermark.css` already places a fixed, decorative mark inside the isolated content panel, under
every card, hidden in the dark scheme unless the set names a dark opacity, and left off paper. The set
only has to name the image and its box. A rule of its own in the override file would draw the same thing
twice and would have to repeat the panel, print and dark handling.

### The variants and the opacities

The light variant uses gray-100 `#e2e2ea`, gray-150 `#d3d4e0` and gray-200 `#c5c6d5` (Cunningham
white-label greys, the set's own) and drops the white sticker outline. At 40% on the `#f4f4f8` ground its
darkest step blends to `#e1e2ea`, which is the set's hairline grey; the ink `#1b1b23` keeps 13:1 over it.
Muted text (`#6b6b80`) over that step measures 4.0:1, under 4.5:1: the mark sits behind the cards, and
muted text lives in cards and in the navigation, which are outside the mark. The dark variant uses
gray-850/800/750 on the `#1c1c24` page at 50%: its lightest step blends to `#2b2b38`, on which the muted
text `#a9a9bd` keeps 6:1 and the text `#e4e4ec` 11:1.

### Size and place

The picture is a 600 x 600 square with the laptop on its bottom edge, so it is drawn whole: a 440px box
24px in from the window's end and bottom edges, the image at `right bottom`. Clipping the laptop base, as
the kvk wordmark is clipped on purpose, would look like a mistake here.

### The image variables sit in the scheme scopes

The light image is declared with the light colours on `:root`; the dark image with the dark colours in
both dark scopes (`prefers-color-scheme` with no chosen theme, and `data-theme-dark` / `data-themes*=dark`),
which the vitest requires to declare the same values, so a page in the dark scheme draws the dark variant
whichever way it got there.
