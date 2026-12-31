<?php

/**
 * Thematiq Compliance Mail Footer Test.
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
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Mail;

use OCA\Thematiq\Mail\ComplianceMailFooter;
use OCP\IL10N;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * The compliance footer block of a themed email.
 */
#[CoversClass(ComplianceMailFooter::class)]
class ComplianceMailFooterTest extends TestCase {

	/**
	 * With nothing configured there is no block at all; with a name, the name is encoded.
	 *
	 * @return void
	 */
	public function testNoConfigGivesNoBlock(): void {
		$l10n = $this->createMock(type: IL10N::class);
		$l10n->expects($this->never())->method('t');
		$footer = new ComplianceMailFooter();

		$this->assertSame(
			expected: '',
			actual: $footer->html(footerConfig: ['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => ''], l10n: $l10n)
		);

		$html = $footer->html(footerConfig: ['orgName' => 'A & B', 'accessibilityUrl' => '', 'privacyUrl' => ''], l10n: $l10n);
		$this->assertStringContainsString(needle: '>A &amp; B</p>', haystack: $html);
		$this->assertStringContainsString(needle: 'nldesign-compliance-footer', haystack: $html);
	}//end testNoConfigGivesNoBlock()

	/**
	 * With only the organisation name configured, one line is written and no link or placeholder for the two unset URLs.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md#scenario-empty-footer-values-are-omitted
	 */
	public function testOnlyTheOrgNameIsWrittenWhenNoUrlIsSet(): void {
		$l10n = $this->createMock(type: IL10N::class);
		$l10n->expects($this->never())->method('t');
		$footer = new ComplianceMailFooter();
		$config = ['orgName' => 'Gemeente Voorbeeld', 'accessibilityUrl' => '', 'privacyUrl' => ''];

		$html = $footer->html(footerConfig: $config, l10n: $l10n);

		$this->assertSame(expected: 1, actual: substr_count($html, '<p '));
		$this->assertStringContainsString(needle: '>Gemeente Voorbeeld</p>', haystack: $html);
		$this->assertStringNotContainsString(needle: '<a ', haystack: $html);
		$this->assertStringNotContainsString(needle: 'href', haystack: $html);
		$this->assertSame(expected: 'Gemeente Voorbeeld' . PHP_EOL, actual: $footer->plain(footerConfig: $config, l10n: $l10n));
	}//end testOnlyTheOrgNameIsWrittenWhenNoUrlIsSet()
}//end class
