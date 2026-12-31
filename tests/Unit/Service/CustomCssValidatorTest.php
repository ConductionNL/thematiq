<?php

/**
 * Tests for the freeform custom CSS sanitiser.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/custom-css-freeform/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomCssValidator;
use PHPUnit\Framework\TestCase;

/**
 * Every rule gets its own test: the validator is the only thing standing
 * between an administrator's free-text box and a stylesheet served on every
 * page of the instance.
 */
class CustomCssValidatorTest extends TestCase {

	/**
	 * The subject under test.
	 *
	 * @var CustomCssValidator
	 */
	private CustomCssValidator $validator;

	/**
	 * Set up the validator.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->validator = new CustomCssValidator();

	}//end setUp()

	/**
	 * Ordinary theming CSS is accepted unchanged.
	 *
	 * @return void
	 */
	public function testAcceptsOrdinaryCss(): void {
		$css = ".app-content { padding: 8px; }\n#header .logo { opacity: .9; }";

		$this->assertSame(expected: [], actual: $this->validator->validate(css: $css));

	}//end testAcceptsOrdinaryCss()

	/**
	 * Empty input is acceptable — it is how an admin clears the layer.
	 *
	 * @return void
	 */
	public function testAcceptsEmptyCss(): void {
		$this->assertSame(expected: [], actual: $this->validator->validate(css: ''));

	}//end testAcceptsEmptyCss()

	/**
	 * @import pulls a remote stylesheet on every page load.
	 *
	 * @return void
	 */
	public function testRejectsImport(): void {
		$errors = $this->validator->validate(css: '@import url("https://example.test/x.css");');

		$this->assertNotEmpty(actual: $errors);
		$this->assertStringContainsStringIgnoringCase(needle: '@import', haystack: implode(' ', $errors));

	}//end testRejectsImport()

	/**
	 * @charset can change how the remaining bytes are decoded.
	 *
	 * @return void
	 */
	public function testRejectsCharset(): void {
		$errors = $this->validator->validate(css: '@charset "utf-8";');

		$this->assertNotEmpty(actual: $errors);
		$this->assertStringContainsString(needle: '@charset', haystack: implode(' ', $errors));

	}//end testRejectsCharset()

	/**
	 * External url() is the classic CSS exfiltration channel.
	 *
	 * @return void
	 */
	public function testRejectsExternalUrl(): void {
		$errors = $this->validator->validate(css: '.x { background: url(https://evil.test/p.png); }');

		$this->assertNotEmpty(actual: $errors);
		$this->assertStringContainsStringIgnoringCase(needle: 'url()', haystack: implode(' ', $errors));

	}//end testRejectsExternalUrl()

	/**
	 * Protocol-relative URLs reach another origin just as well as https://.
	 *
	 * @return void
	 */
	public function testRejectsProtocolRelativeUrl(): void {
		$this->assertNotEmpty(actual: $this->validator->validate(css: '.x { background: url(//evil.test/p.png); }'));

	}//end testRejectsProtocolRelativeUrl()

	/**
	 * The refusal names the disallowed URL itself, for an absolute scheme and a
	 * protocol-relative reference alike, also behind an allowed data: URI.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-external-url-rejected
	 *
	 * @return void
	 */
	public function testTheRefusalNamesTheDisallowedUrl(): void {
		$cases = [
			'.x { background: url(https://example.invalid/track.png); }' => 'https://example.invalid/track.png',
			".x { background: url('//example.invalid/x'); }"              => '//example.invalid/x',
			'.a { background: url(data:image/png;base64,AA==); } .b { cursor: url("ftp://example.invalid/c.cur"), auto; }' => 'ftp://example.invalid/c.cur',
		];
		foreach ($cases as $css => $url) {
			$errors = $this->validator->validate(css: $css);
			$this->assertCount(expectedCount: 1, haystack: $errors, message: $css);
			$this->assertStringContainsString(needle: '"' . $url . '"', haystack: $errors[0], message: $css);
		}

	}//end testTheRefusalNamesTheDisallowedUrl()

	/**
	 * Relative same-origin references stay usable for legitimate theming.
	 *
	 * @return void
	 */
	public function testAcceptsRelativeUrl(): void {
		$this->assertSame(expected: [], actual: $this->validator->validate(css: '.x { background: url(../img/logo.svg); }'));

	}//end testAcceptsRelativeUrl()

	/**
	 * data: URIs cannot reach another origin, so they remain permitted.
	 *
	 * @return void
	 */
	public function testAcceptsDataUri(): void {
		$css = '.x { background: url(data:image/gif;base64,R0lGODlhAQABAAAAACw=); }';

		$this->assertSame(expected: [], actual: $this->validator->validate(css: $css));

	}//end testAcceptsDataUri()

	/**
	 * A legitimate data: URI must not disable the block on the OTHER url()
	 * references in the same document (issue #193).
	 *
	 * The original rule asked two DOCUMENT-GLOBAL questions — "is there a
	 * data: anywhere?" and "is there an http(s)/`//` anywhere?" — instead of
	 * asking them of the offending match, so one data: URI earlier in the
	 * stylesheet accepted every non-http(s) scheme after it.
	 *
	 * @return void
	 */
	public function testRejectsForeignSchemeAfterDataUri(): void {
		$schemes = [
			'ftp://evil.test/x.png',
			'chrome-extension://abcdefghijklmnop/x.png',
			'file:///etc/passwd',
			'//evil.test/x.png',
			'https://evil.test/x.png',
		];

		foreach ($schemes as $scheme) {
			$css = '.a { background: url(data:image/gif;base64,R0lGODlhAQABAAAAACw=); }' . "\n"
				. '.b { background: url(' . $scheme . '); }';

			$errors = $this->validator->validate(css: $css);

			$this->assertNotEmpty(
				actual: $errors,
				message: $scheme . ' must still be rejected when a data: URI appears earlier in the same document.'
			);
			$this->assertStringContainsStringIgnoringCase(needle: 'url()', haystack: implode(' ', $errors));
		}

	}//end testRejectsForeignSchemeAfterDataUri()

	/**
	 * The same bypass in the other order — the data: URI AFTER the offending
	 * reference — must not be accepted either.
	 *
	 * @return void
	 */
	public function testRejectsForeignSchemeBeforeDataUri(): void {
		$css = '.b { background: url(ftp://evil.test/x.png); }' . "\n"
			. '.a { background: url(data:image/gif;base64,R0lGODlhAQABAAAAACw=); }';

		$this->assertNotEmpty(actual: $this->validator->validate(css: $css));

	}//end testRejectsForeignSchemeBeforeDataUri()

	/**
	 * A non-http(s) scheme on its own stays rejected.
	 *
	 * @return void
	 */
	public function testRejectsForeignSchemeWithoutDataUri(): void {
		$this->assertNotEmpty(actual: $this->validator->validate(css: '.x { background: url(ftp://evil.test/x.png); }'));

	}//end testRejectsForeignSchemeWithoutDataUri()

	/**
	 * The counter-control for the fix: legitimate documents that mix several
	 * data: URIs with relative references must STILL be accepted. A rule that
	 * rejects everything is not a fix.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-same-origin-and-data-urls-permitted
	 */
	public function testAcceptsMultipleDataUrisAndRelativePaths(): void {
		$css = '.a { background: url(data:image/gif;base64,R0lGODlhAQABAAAAACw=); }' . "\n"
			. '.b { background: url("data:image/svg+xml;base64,PHN2Zy8+"); }' . "\n"
			. ".c { background: url('../img/logo.svg'); }\n"
			. '.d { background: url(/apps/thematiq/img/logo.svg); }';

		$this->assertSame(expected: [], actual: $this->validator->validate(css: $css));

	}//end testAcceptsMultipleDataUrisAndRelativePaths()

	/**
	 * Legacy script-execution vectors are refused.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-script-execution-vectors-rejected
	 */
	public function testRejectsScriptExecutionVectors(): void {
		$cases = [
			'expression(' => '.x { width: expression(alert(1)); }',
			'behavior:' => '.x { behavior: url(x.htc); }',
			'-moz-binding:' => '.x { -moz-binding: url(x.xml); }',
		];
		foreach ($cases as $construct => $css) {
			$errors = $this->validator->validate(css: $css);

			$this->assertNotEmpty(actual: $errors, message: $construct);
			$this->assertStringContainsString(needle: $construct, haystack: implode(' ', $errors), message: $construct);
		}

	}//end testRejectsScriptExecutionVectors()

	/**
	 * HTML breakout sequences are refused as defence in depth.
	 *
	 * @return void
	 */
	public function testRejectsHtmlBreakout(): void {
		$this->assertNotEmpty(actual: $this->validator->validate(css: '.x { color: red; } </style><script>alert(1)</script>'));

	}//end testRejectsHtmlBreakout()

	/**
	 * Scenario: Markup breakout strings rejected. Each of `</style` and `<script`,
	 * in any case and with spacing, is refused with the error that says HTML tags
	 * are not allowed, and clean CSS beside them is not.
	 *
	 * @spec openspec/specs/custom-css-freeform/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-markup-breakout-strings-rejected
	 */
	public function testEachMarkupBreakoutStringIsRefusedWithItsReason(): void {
		foreach (['</style>', '</STYLE>', '</ style>', '<script>', '<SCRIPT src=x>', '< script>'] as $breakout) {
			$errors = $this->validator->validate(css: ".x { color: red; } {$breakout}");
			$this->assertSame(
				expected: ['HTML tags are not allowed in custom CSS.'],
				actual: $errors,
				message: $breakout
			);
		}

		$this->assertSame(expected: [], actual: $this->validator->validate(css: '.x { color: red; }'));
	}//end testEachMarkupBreakoutStringIsRefusedWithItsReason()

	/**
	 * A reserved variable at :root is named in the error.
	 *
	 * @return void
	 */
	public function testNamesAReservedVariableAtRoot(): void {
		$errors = $this->validator->validate(css: ':root { --color-main-background: #000000; }');

		$this->assertCount(expectedCount: 1, haystack: $errors);
		$this->assertStringContainsString(needle: '--color-main-background is reserved', haystack: $errors[0]);

	}//end testNamesAReservedVariableAtRoot()

	/**
	 * A custom property off the reserved list is accepted, at :root and in use.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-non-reserved-custom-properties-are-permitted
	 */
	public function testAcceptsANonReservedCustomProperty(): void {
		$css = ':root { --my-brand-accent: #123456; } .x { color: var(--my-brand-accent); }';

		$this->assertSame(expected: [], actual: $this->validator->validate(css: $css));

	}//end testAcceptsANonReservedCustomProperty()

	/**
	 * Freeform CSS may use an own token as soon as it exists: a var() of an
	 * --nldesign-org-* token passes the validator unchanged.
	 *
	 * @spec openspec/specs/own-tokens/spec.md
	 *
	 * @return void
	 */
	public function testAcceptsAnOwnTokenInUse(): void {
		$css = '.header-menu { border-color: var(--nldesign-org-brand-accent); }';

		$this->assertSame(expected: [], actual: $this->validator->validate(css: $css));
	}//end testAcceptsAnOwnTokenInUse()

	/**
	 * Reserved dark-mode variables cannot be set from freeform CSS.
	 *
	 * @return void
	 */
	public function testRejectsReservedDarkModeVariables(): void {
		foreach (CustomCssValidator::RESERVED_VARIABLES as $reserved) {
			$errors = $this->validator->validate(css: ':root { ' . $reserved . ': #fff; }');

			$this->assertNotEmpty(
				actual: $errors,
				message: $reserved . ' must be rejected (REQ-CSS-007 dark-mode derivation).'
			);
		}

	}//end testRejectsReservedDarkModeVariables()

	/**
	 * A reserved variable is caught under ANY selector, not just :root.
	 *
	 * @return void
	 * @spec openspec/specs/custom-css-freeform/spec.md#scenario-reserved-variable-declared-on-an-arbitrary-selector-is-also-rejected
	 */
	public function testRejectsReservedVariableOutsideRoot(): void {
		$this->assertNotEmpty(
			actual: $this->validator->validate(css: '.sneaky { --color-background-plain: #000; }')
		);

		$errors = $this->validator->validate(css: 'body.some-class { --background-invert-if-dark: 0; }');
		$this->assertCount(expectedCount: 1, haystack: $errors);
		$this->assertStringContainsString(needle: '--background-invert-if-dark is reserved', haystack: $errors[0]);

	}//end testRejectsReservedVariableOutsideRoot()

	/**
	 * An unbalanced brace would swallow the rest of the cascade.
	 *
	 * @return void
	 */
	public function testRejectsUnbalancedBraces(): void {
		foreach (['.x { color: red;', '.x { color: red; } }'] as $css) {
			$errors = $this->validator->validate(css: $css);

			$this->assertNotEmpty(actual: $errors, message: $css);
			$this->assertStringContainsString(needle: 'Unbalanced braces', haystack: implode(' ', $errors), message: $css);
		}

	}//end testRejectsUnbalancedBraces()

	/**
	 * Braces inside strings and comments are not structural.
	 *
	 * @return void
	 */
	public function testBracesInStringsAndCommentsAreIgnored(): void {
		$this->assertSame(expected: [], actual: $this->validator->validate(css: '.x::after { content: "{"; }'));
		$this->assertSame(expected: [], actual: $this->validator->validate(css: '/* a { brace */ .x { color: red; }'));

	}//end testBracesInStringsAndCommentsAreIgnored()

	/**
	 * An escaped quote does not end a string, so a brace after it is still quoted.
	 *
	 * @return void
	 */
	public function testEscapedQuoteKeepsTheStringOpen(): void {
		$this->assertSame(expected: [], actual: $this->validator->validate(css: '.x::after { content: "\\"{"; }'));
		$this->assertSame(expected: [], actual: $this->validator->validate(css: ".x::after { content: '\\'}'; }"));
	}//end testEscapedQuoteKeepsTheStringOpen()

	/**
	 * An unterminated comment or string runs to the end, so the braces inside it are not structural.
	 *
	 * @return void
	 */
	public function testUnterminatedCommentAndStringRunToTheEnd(): void {
		$this->assertSame(expected: [], actual: $this->validator->validate(css: '.x { color: red; } /* { trailing'));
		$this->assertNotEmpty(actual: $this->validator->validate(css: '.x { content: "} trailing'));
	}//end testUnterminatedCommentAndStringRunToTheEnd()

	/**
	 * Oversized submissions are refused.
	 *
	 * @return void
	 */
	public function testRejectsOversizedPayload(): void {
		$css = str_repeat('a', (CustomCssValidator::MAX_BYTES + 1));

		$errors = $this->validator->validate(css: $css);

		$this->assertNotEmpty(actual: $errors);
		$this->assertStringContainsStringIgnoringCase(needle: 'limit', haystack: implode(' ', $errors));

	}//end testRejectsOversizedPayload()

	/**
	 * Validation is all-or-nothing and reports EVERY reason at once.
	 *
	 * @return void
	 */
	public function testReportsEveryViolationAtOnce(): void {
		$css = '@import url("https://evil.test/a.css"); .x { background: url(https://evil.test/b.png); }';

		$errors = $this->validator->validate(css: $css);

		$this->assertGreaterThanOrEqual(minimum: 2, actual: count($errors), message: 'Both the @import and the external url() must be reported.');

	}//end testReportsEveryViolationAtOnce()

}//end class
