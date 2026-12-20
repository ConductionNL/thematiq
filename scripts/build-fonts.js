#!/usr/bin/env node

/**
 * Self-hosted webfont layer — generator and drift check.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * One table, two stylesheets. `FAMILIES` below is the only place that says
 * which typefaces thematiq self-hosts, under which licence, from which upstream
 * package, and in which weights; this script writes
 * `css/systems/nldesign/fonts.css` (the layer the nldesign design system links
 * on a Nextcloud instance) and `css/fonts.css` (the layer portaliq links for a
 * public portal) from it.
 *
 * WHY THIS IS A TABLE AND NOT A STRING. The former version of this script held
 * one hard-coded Fira Sans stylesheet and wrote it over `css/fonts.css`. Source
 * Sans 3 was later added to that file by hand for the (EXAMPLE) Gemeente set,
 * so `npm run build` would have silently deleted it, and
 * `css/systems/nldesign/fonts.css` — the file that actually matters on an
 * instance — was not written by any generator at all, just kept identical by
 * hand. `--check` now fails on either kind of drift.
 *
 * WHY A FAMILY IS HERE OR IS NOT. A family is listed only when we may
 * redistribute the bytes: SIL OFL 1.1 or Apache 2.0, with the upstream
 * copyright notice recorded and a REUSE.toml entry for the binaries. A set that
 * names a family we may NOT redistribute (Avenir, DIN, Bolder, Karbon, Sofia
 * Pro, greycliff-cf, neue-haas-grotesk, RijksoverheidSans, Calibri, a Monotype
 * `W01` webfont) gets a `font` block in `token-sets.json` saying so, and the
 * admin UI asks for an upload. Shipping a lookalike under the brand's name
 * would be worse than falling back, because nobody would ever find out.
 *
 * Usage:
 *   node scripts/build-fonts.js            # write both stylesheets
 *   node scripts/build-fonts.js --check    # exit 1 when either has drifted
 */

'use strict'

const fs = require('fs')
const path = require('path')

const REPO_ROOT = path.resolve(__dirname, '..')

/**
 * The output stylesheets, and where each resolves `url()` from.
 *
 * Both directories carry their own copy of the binaries, as `css/fonts/` and
 * `css/systems/nldesign/fonts/` already did for Fira Sans, so neither layer can
 * break the other by moving a file.
 */
const OUTPUTS = [
	{
		css: 'css/systems/nldesign/fonts.css',
		fontsDir: 'css/systems/nldesign/fonts',
	},
	{ css: 'css/fonts.css', fontsDir: 'css/fonts' },
]

/**
 * Every typeface thematiq self-hosts.
 *
 * Which shipped set names which family is NOT repeated here, because it would
 * be a second copy of a fact the stylesheets already hold.
 * tests/Unit/Service/TokenSetFontAuditTest.php reads the real
 * `--nldesign-font-family` of every shipped set, resolves its var() chain and
 * fails when a set names a family no linked stylesheet serves and
 * `token-sets.json` declares nothing about it.
 */
/**
 * The faces of a family, each followed by a face for U+2E31 WORD SEPARATOR
 * MIDDLE DOT with the same weight and style. Fira Sans has no glyph for it,
 * Deck writes "Modified: ... ⸱ Created: ..." with it, and most systems then
 * drew an empty box. `fira-sans-separator.otf` holds only Fira's own middle
 * dot under that code point. A face per weight and style, because a browser
 * looks for a missing character only among faces with the same descriptors.
 *
 * @param {Array<object>} faces The family's faces.
 * @return {Array<object>} The faces with their separator faces.
 */
function withSeparator(faces) {
	return faces.flatMap((face) => [
		face,
		{
			weight: face.weight,
			style: face.style,
			file: 'fira-sans-separator',
			formats: ['otf'],
			unicodeRange: 'U+2E31',
		},
	])
}

const FAMILIES = [
	{
		family: 'Fira Sans',
		spdx: 'OFL-1.1',
		copyright:
			'2012-2015 The Mozilla Foundation and Telefonica S.A. (https://github.com/mozilla/Fira)',
		upstream: '@fontsource/fira-sans',
		note: 'The NL Design System default, and the open-source stand-in for RijksoverheidSansWebText. Medium and SemiBold are there for sets whose design uses four weights (zuiddrecht).',
		faces: withSeparator([
			{
				weight: 400,
				style: 'normal',
				local: 'Fira Sans',
				file: 'fira-sans-latin-400-normal',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 400,
				style: 'italic',
				local: 'Fira Sans Italic',
				file: 'fira-sans-latin-400-italic',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Fira Sans Medium',
				file: 'fira-sans-latin-500-normal',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 500,
				style: 'italic',
				local: 'Fira Sans Medium Italic',
				file: 'fira-sans-latin-500-italic',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Fira Sans SemiBold',
				file: 'fira-sans-latin-600-normal',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 600,
				style: 'italic',
				local: 'Fira Sans SemiBold Italic',
				file: 'fira-sans-latin-600-italic',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Fira Sans Bold',
				file: 'fira-sans-latin-700-normal',
				formats: ['woff2', 'woff'],
			},
			{
				weight: 700,
				style: 'italic',
				local: 'Fira Sans Bold Italic',
				file: 'fira-sans-latin-700-italic',
				formats: ['woff2', 'woff'],
			},
		]),
	},
	{
		family: 'Source Sans 3',
		spdx: 'OFL-1.1',
		copyright:
			"2010-2020 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
		upstream: '@fontsource/source-sans-3 5.3.0',
		note: 'Named by the (EXAMPLE) Gemeente set and by nora.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Source Sans 3',
				file: 'source-sans-3-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Source Sans 3 SemiBold',
				file: 'source-sans-3-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Source Sans 3 Bold',
				file: 'source-sans-3-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Source Sans',
		spdx: 'OFL-1.1',
		copyright:
			"2010-2020 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
		upstream: '@fontsource/source-sans-3 5.3.0',
		note: 'Epe names the design without a release number; the Source Sans 3 files are served under that name.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Source Sans 3',
				file: 'source-sans-3-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Source Sans 3 SemiBold',
				file: 'source-sans-3-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Source Sans 3 Bold',
				file: 'source-sans-3-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Source Sans Pro',
		spdx: 'OFL-1.1',
		copyright:
			"2010-2020 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'",
		upstream: '@fontsource/source-sans-pro 5.3.0',
		note: 'Source Sans 3 is the newer release of the same design; three sets name the older name, so the older name is served.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Source Sans Pro',
				file: 'source-sans-pro-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Source Sans Pro SemiBold',
				file: 'source-sans-pro-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Source Sans Pro Bold',
				file: 'source-sans-pro-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Open Sans',
		spdx: 'OFL-1.1',
		copyright:
			'2020 The Open Sans Project Authors (https://github.com/googlefonts/opensans)',
		upstream: '@fontsource/open-sans 5.3.0',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Open Sans',
				file: 'open-sans-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Open Sans SemiBold',
				file: 'open-sans-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Open Sans Bold',
				file: 'open-sans-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Lato',
		spdx: 'OFL-1.1',
		copyright:
			'2010-2011 by tyPoland Lukasz Dziedzic (team@latofonts.com) with Reserved Font Name "Lato"',
		upstream: '@fontsource/lato 5.3.0',
		note: 'Upstream ships no 600 cut, so 600 is left to the browser to synthesise from 400/700.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Lato',
				file: 'lato-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Lato Bold',
				file: 'lato-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Carlito',
		spdx: 'OFL-1.1',
		copyright:
			'2013 The Carlito Project Authors (https://github.com/googlefonts/carlito)',
		upstream: '@fontsource/carlito 5.3.0',
		note: 'Metric-compatible with Calibri, so a set that names Calibri (baarn) sets the same measure where Calibri is not installed. Upstream ships 400 and 700 only.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Carlito',
				file: 'carlito-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Carlito Bold',
				file: 'carlito-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Roboto',
		spdx: 'OFL-1.1',
		copyright:
			'2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)',
		upstream: '@fontsource/roboto 5.3.0',
		note: 'Light (300) is there for kvk, whose login intro and aside copy are set in it.',
		faces: [
			{
				weight: 300,
				style: 'normal',
				local: 'Roboto Light',
				file: 'roboto-latin-300-normal',
				formats: ['woff2'],
			},
			{
				weight: 400,
				style: 'normal',
				local: 'Roboto',
				file: 'roboto-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Roboto SemiBold',
				file: 'roboto-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Roboto Bold',
				file: 'roboto-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'IBM Plex Sans',
		spdx: 'OFL-1.1',
		copyright:
			'2017 IBM Corp. with Reserved Font Name "Plex" (https://github.com/IBM/plex)',
		upstream: '@fontsource/ibm-plex-sans 5.3.0',
		note: 'Medium (500) is there for esdoornveen, whose design uses four weights.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'IBM Plex Sans',
				file: 'ibm-plex-sans-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'IBM Plex Sans Medium',
				file: 'ibm-plex-sans-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'IBM Plex Sans SemiBold',
				file: 'ibm-plex-sans-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'IBM Plex Sans Bold',
				file: 'ibm-plex-sans-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'IBM Plex Mono',
		spdx: 'OFL-1.1',
		copyright:
			'2017 IBM Corp. with Reserved Font Name "Plex" (https://github.com/IBM/plex)',
		upstream: '@fontsource/ibm-plex-mono 5.3.0',
		note: 'Codes such as crebo numbers and exam codes in the esdoornveen set. The 400 file keeps the name it had in css/fonts-conduction.css, a stylesheet retired on 12 Oct 2026; it is byte-identical to the package file ibm-plex-mono-latin-400-normal.woff2.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'IBM Plex Mono',
				file: 'ibm-plex-mono-latin-400',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'IBM Plex Mono Medium',
				file: 'ibm-plex-mono-latin-500-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Lexend',
		spdx: 'OFL-1.1',
		copyright:
			'2019 The Lexend Project Authors (https://github.com/googlefonts/lexend)',
		upstream: '@fontsource/lexend 5.3.0',
		note: 'Named by the wilgenboom set.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Lexend',
				file: 'lexend-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Lexend Medium',
				file: 'lexend-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Lexend SemiBold',
				file: 'lexend-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Lexend Bold',
				file: 'lexend-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Red Hat Display',
		spdx: 'OFL-1.1',
		copyright:
			'2024 The Red Hat Project Authors (https://github.com/RedHatOfficial/RedHatFont)',
		upstream: '@fontsource/red-hat-display 5.3.0',
		note: 'The heading face of the vaartveld set.',
		faces: [
			{
				weight: 600,
				style: 'normal',
				local: 'Red Hat Display SemiBold',
				file: 'red-hat-display-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Red Hat Display Bold',
				file: 'red-hat-display-latin-700-normal',
				formats: ['woff2'],
			},
			{
				weight: 800,
				style: 'normal',
				local: 'Red Hat Display ExtraBold',
				file: 'red-hat-display-latin-800-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Red Hat Text',
		spdx: 'OFL-1.1',
		copyright:
			'2024 The Red Hat Project Authors (https://github.com/RedHatOfficial/RedHatFont)',
		upstream: '@fontsource/red-hat-text 5.3.0',
		note: 'The text face of the vaartveld set.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Red Hat Text',
				file: 'red-hat-text-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Red Hat Text Medium',
				file: 'red-hat-text-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Red Hat Text SemiBold',
				file: 'red-hat-text-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Red Hat Text Bold',
				file: 'red-hat-text-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Barlow',
		spdx: 'OFL-1.1',
		copyright: '2017 The Barlow Project Authors (https://github.com/jpt/barlow)',
		upstream: '@fontsource/barlow 5.3.0',
		note: 'The text face of the warmtepompacademie set.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Barlow',
				file: 'barlow-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Barlow Medium',
				file: 'barlow-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Barlow SemiBold',
				file: 'barlow-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Barlow Bold',
				file: 'barlow-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Barlow Semi Condensed',
		spdx: 'OFL-1.1',
		copyright: '2017 The Barlow Project Authors (https://github.com/jpt/barlow)',
		upstream: '@fontsource/barlow-semi-condensed 5.3.0',
		note: 'The heading face of the warmtepompacademie set.',
		faces: [
			{
				weight: 600,
				style: 'normal',
				local: 'Barlow Semi Condensed SemiBold',
				file: 'barlow-semi-condensed-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Barlow Semi Condensed Bold',
				file: 'barlow-semi-condensed-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Clear Sans',
		spdx: 'Apache-2.0',
		copyright: '2012 Intel Corporation (https://github.com/intel/clear-sans)',
		upstream: '@fontsource/clear-sans 5.3.0',
		note: 'Apache 2.0, not OFL, so its licence text travels in LICENSES/Apache-2.0.txt rather than in the OFL notice.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Clear Sans',
				file: 'clear-sans-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Clear Sans Bold',
				file: 'clear-sans-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Figtree',
		spdx: 'OFL-1.1',
		copyright:
			'2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree)',
		upstream: '@fontsource/figtree',
		note: 'One variable file covering 300-900, which is why this family declares a weight RANGE rather than three cuts.',
		faces: [
			{
				weight: '300 900',
				style: 'normal',
				local: 'Figtree',
				file: 'figtree-latin-variable',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Nunito Sans',
		spdx: 'OFL-1.1',
		copyright:
			'2016 The Nunito Sans Project Authors (https://github.com/Fonthausen/NunitoSans)',
		upstream: '@fontsource/nunito-sans 5.3.1',
		note: 'The open stand-in for Rijksoverheid Sans in the commonground set; 800 is the display line of the boards.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Nunito Sans',
				file: 'nunito-sans-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Nunito Sans SemiBold',
				file: 'nunito-sans-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Nunito Sans Bold',
				file: 'nunito-sans-latin-700-normal',
				formats: ['woff2'],
			},
			{
				weight: 800,
				style: 'normal',
				local: 'Nunito Sans ExtraBold',
				file: 'nunito-sans-latin-800-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Nunito',
		spdx: 'OFL-1.1',
		copyright:
			'2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)',
		upstream: '@fontsource/nunito 5.3.1',
		note: 'The commonground boards draw their eyebrows and footer column titles in Nunito 800 (not Nunito Sans); only that face is bundled.',
		faces: [
			{
				weight: 800,
				style: 'normal',
				local: 'Nunito ExtraBold',
				file: 'nunito-latin-800-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Montserrat',
		spdx: 'OFL-1.1',
		copyright:
			'2011 The Montserrat Project Authors (https://github.com/JulietaUla/Montserrat)',
		upstream: '@fontsource/montserrat 5.3.1',
		note: 'The typeface office.eu serves itself, for the officeeu set; 700 is reserved for the biggest numbers.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Montserrat',
				file: 'montserrat-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Montserrat Medium',
				file: 'montserrat-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Montserrat SemiBold',
				file: 'montserrat-latin-600-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Montserrat Bold',
				file: 'montserrat-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		family: 'Poppins',
		spdx: 'OFL-1.1',
		copyright:
			'2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins)',
		upstream: '@fontsource/poppins 5.3.1',
		note: 'The typeface proxy.nl serves itself, for the proxyservices set; 600 is its weight for headings and buttons.',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Poppins',
				file: 'poppins-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Poppins Medium',
				file: 'poppins-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 600,
				style: 'normal',
				local: 'Poppins SemiBold',
				file: 'poppins-latin-600-normal',
				formats: ['woff2'],
			},
		],
	},
]

/**
 * Bundled typefaces whose `@font-face` lives in another stylesheet, listed here
 * so the licence notice beside the binaries still names them.
 *
 * Holds Roboto Medium, which only the kvk override declares. IBM Plex Mono
 * sat here until it moved into FAMILIES for the esdoornveen set, because only
 * `css/fonts-conduction.css`, a layer no design
 * system linked (retired on 12 Oct 2026), declared it: generating the notice from the emitting table
 * alone had dropped it from `css/fonts/OFL.txt`. Keep the table for the next
 * family in that position.
 */
const NOTICE_ONLY = [
	{
		// Public Sans: the frankendesk set's own override
		// (css/token-overrides/frankendesk.css) declares these faces, so they
		// reach no other set.
		family: 'Public Sans',
		spdx: 'OFL-1.1',
		copyright:
			'2015 The Public Sans Project Authors (https://github.com/uswds/public-sans)',
		upstream: '@fontsource/public-sans 5.3.0',
		faces: [
			{
				weight: 400,
				style: 'normal',
				local: 'Public Sans',
				file: 'public-sans-latin-400-normal',
				formats: ['woff2'],
			},
			{
				weight: 500,
				style: 'normal',
				local: 'Public Sans Medium',
				file: 'public-sans-latin-500-normal',
				formats: ['woff2'],
			},
			{
				weight: 700,
				style: 'normal',
				local: 'Public Sans Bold',
				file: 'public-sans-latin-700-normal',
				formats: ['woff2'],
			},
		],
	},
	{
		// Roboto Medium: the kvk set's own override (css/token-overrides/kvk.css)
		// declares this face, so it reaches no other set that names Roboto.
		family: 'Roboto',
		spdx: 'OFL-1.1',
		copyright:
			'2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)',
		upstream: '@fontsource/roboto 5.3.0',
		faces: [
			{
				weight: 500,
				style: 'normal',
				local: 'Roboto Medium',
				file: 'roboto-latin-500-normal',
				formats: ['woff2'],
			},
		],
	},
]

/**
 * The notice file each licence's bundled families are named in, beside the
 * binaries. The licence text inside each file is preserved; only the copyright
 * lines above it are generated.
 */
const NOTICES = {
	'OFL-1.1': 'OFL.txt',
	'Apache-2.0': 'APACHE-2.0.txt',
}

/** The CSS format hint of a file extension that differs from it. */
const FORMAT_HINTS = {
	otf: 'opentype',
	ttf: 'truetype',
}

/** Render one @font-face block. */
function renderFace(family, face) {
	const sources = (
		face.local === undefined ? [] : [`local('${face.local}')`]
	).concat(
		face.formats.map(
			(format) =>
				`url('${family.dir}/${face.file}.${format}') format('${FORMAT_HINTS[format] ?? format}')`,
		),
	)

	return [
		'@font-face {',
		`\tfont-family: '${family.family}';`,
		'\tsrc:',
		sources.map((source) => `\t\t${source}`).join(',\n') + ';',
		`\tfont-weight: ${face.weight};`,
		`\tfont-style: ${face.style};`,
		'\tfont-display: swap;',
	]
		.concat(
			face.unicodeRange === undefined
				? []
				: [`\tunicode-range: ${face.unicodeRange};`],
		)
		.concat(['}'])
		.join('\n')
}

/** Render one family's comment header plus its faces. */
function renderFamily(family, dir) {
	const header = [
		'/*',
		` * ${family.family} — ${family.spdx}.`,
		` * Copyright ${family.copyright}.`,
		` * From ${family.upstream}, latin subset.`,
	]
	if (family.note !== undefined) {
		header.push(` * ${family.note}`)
	}
	header.push(' */')

	const withDir = Object.assign({}, family, { dir })

	return [header.join('\n')]
		.concat(family.faces.map((face) => renderFace(withDir, face)))
		.join('\n\n')
}

/** Render a whole stylesheet for one output. */
function renderStylesheet(output) {
	const dir =
		path.basename(output.fontsDir) === 'fonts' ? 'fonts' : output.fontsDir
	const banner = [
		'/**',
		' * Self-hosted webfonts.',
		' *',
		' * GENERATED by scripts/build-fonts.js from its FAMILIES table — do not edit by',
		' * hand. Add a family there (with its licence and copyright, plus a REUSE.toml',
		' * entry for the binaries) and re-run `npm run build:fonts`.',
		' *',
		' * SELF-HOSTED, NOT LINKED TO GOOGLE. A government page must not make its',
		' * visitors announce themselves to a third party to read it, and a page that',
		' * only renders correctly when an external host answers is a page with an outage',
		' * nobody owns.',
		' *',
		' * `font-display: swap` throughout, so text is readable while a face loads.',
		' *',
		' * SPDX-License-Identifier: EUPL-1.2',
		' * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>',
		' */',
	].join('\n')

	return (
		[banner]
			.concat(FAMILIES.map((family) => renderFamily(family, dir)))
			.join('\n\n') + '\n'
	)
}

/** Every binary the table names, relative to one output's font directory. */
function expectedBinaries() {
	const files = new Set()
	for (const family of FAMILIES) {
		for (const face of family.faces) {
			for (const format of face.formats) {
				files.add(`${face.file}.${format}`)
			}
		}
	}

	return [...files]
}

/**
 * The notice an OFL (or Apache) font directory must carry beside the binaries.
 *
 * The SIL OFL lets these files be redistributed only WITH the copyright notice
 * and the licence text, so the notice travels next to the fonts rather than
 * only in REUSE.toml — a packager that strips metadata still ships it. Only the
 * notice lines are generated: the licence body already in the file is preserved
 * byte for byte, because a generator must never be the thing that edits a
 * licence text.
 *
 * Before this was generated, `css/fonts/OFL.txt` named Fira Sans, Figtree and
 * IBM Plex Mono and the nldesign one named only Fira Sans, while both
 * directories had shipped Source Sans 3 since the (EXAMPLE) Gemeente set. The
 * hand-maintained list in tests/vitest/fontLicences.spec.js did not name Source
 * Sans 3 either, so nothing failed.
 *
 * @param {string} dir     The font directory, relative to the repo root.
 * @param {string} spdx    The licence identifier to collect families for.
 * @param {string} notice  The file name of the notice in that directory.
 *
 * @return {string|null} The rendered notice, or null when the file has no
 *                       preservable licence body to append to.
 */
function renderNotice(dir, spdx, notice) {
	const target = path.join(REPO_ROOT, dir, notice)
	let current = null
	try {
		current = fs.readFileSync(target, 'utf8')
	} catch {
		return null
	}

	const marker = 'licensed under the'
	const index = current.indexOf(marker)
	if (index === -1) {
		return null
	}

	const present = fs.readdirSync(path.join(REPO_ROOT, dir))
	const lines = []
	for (const family of FAMILIES.concat(NOTICE_ONLY)) {
		if (family.spdx !== spdx) {
			continue
		}
		const ships = family.faces.some((face) =>
			face.formats.some((format) =>
				present.includes(`${face.file}.${format}`),
			),
		)
		if (ships === false) {
			continue
		}
		const line = `${family.family}: Copyright ${family.copyright}`
		if (lines.includes(line) === false) {
			lines.push(line)
		}
	}

	return lines.join('\n') + '\n\n' + current.slice(index)
}

/**
 * Font binaries in a directory that no table claims.
 *
 * A notice generated from a table can only name what the table knows, so the
 * table has to be complete. This reports the gap from the other side: any
 * woff/woff2/ttf/otf file in a font directory that neither FAMILIES nor
 * NOTICE_ONLY accounts for, which is a binary shipping with no recorded
 * copyright holder.
 *
 * @param {string} dir The font directory, relative to the repo root.
 *
 * @return {Array<string>} The unclaimed file names.
 */
function unclaimedBinaries(dir) {
	const claimed = new Set()
	for (const family of FAMILIES.concat(NOTICE_ONLY)) {
		for (const face of family.faces) {
			for (const format of face.formats) {
				claimed.add(`${face.file}.${format}`)
			}
		}
	}

	return fs
		.readdirSync(path.join(REPO_ROOT, dir))
		.filter((file) => /\.(woff2?|ttf|otf)$/i.test(file))
		.filter((file) => claimed.has(file) === false)
}

function main() {
	const check = process.argv.slice(2).includes('--check')
	const problems = []

	for (const output of OUTPUTS) {
		const target = path.join(REPO_ROOT, output.css)
		const rendered = renderStylesheet(output)

		if (check === true) {
			let current = null
			try {
				current = fs.readFileSync(target, 'utf8')
			} catch {
				problems.push(`${output.css} is missing`)
				continue
			}
			if (current !== rendered) {
				problems.push(
					`${output.css} has drifted from scripts/build-fonts.js — run \`npm run build:fonts\``,
				)
			}
		} else {
			fs.writeFileSync(target, rendered)
			console.log(`✓ Wrote ${output.css}`)
		}

		for (const file of expectedBinaries()) {
			const binary = path.join(REPO_ROOT, output.fontsDir, file)
			if (fs.existsSync(binary) === false) {
				problems.push(`${output.fontsDir}/${file} is missing`)
			}
		}

		for (const file of unclaimedBinaries(output.fontsDir)) {
			problems.push(
				`${output.fontsDir}/${file} is a font binary no table in scripts/build-fonts.js claims, so its copyright holder is recorded nowhere`,
			)
		}

		for (const [spdx, file] of Object.entries(NOTICES)) {
			const notice = renderNotice(output.fontsDir, spdx, file)
			if (notice === null) {
				problems.push(
					`${output.fontsDir}/${file} is missing or carries no licence text`,
				)
				continue
			}
			if (check === true) {
				if (
					fs.readFileSync(
						path.join(REPO_ROOT, output.fontsDir, file),
						'utf8',
					) !== notice
				) {
					problems.push(
						`${output.fontsDir}/${file} does not name every bundled ${spdx} family — run \`npm run build:fonts\``,
					)
				}
				continue
			}
			fs.writeFileSync(path.join(REPO_ROOT, output.fontsDir, file), notice)
			console.log(`✓ Wrote ${output.fontsDir}/${file}`)
		}
	}

	if (problems.length > 0) {
		console.error('[build:fonts] ' + problems.length + ' problem(s):')
		for (const problem of problems) {
			console.error('  - ' + problem)
		}
		process.exit(1)
	}

	console.log(
		`[build:fonts] ${FAMILIES.length} self-hosted families, ${expectedBinaries().length} files per layer — ${check === true ? 'no drift' : 'written'}.`,
	)
}

module.exports = {
	FAMILIES,
	NOTICE_ONLY,
	OUTPUTS,
	renderStylesheet,
	expectedBinaries,
}

if (require.main === module) {
	main()
}
