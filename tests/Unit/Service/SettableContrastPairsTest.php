<?php

/**
 * The selection and highlight colours a set can now move are audited.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\SettableContrastPairs;
use PHPUnit\Framework\TestCase;

class SettableContrastPairsTest extends TestCase {

	/**
	 * A set that only moves the selected text is audited against the derived wash.
	 *
	 * @return void
	 */
	public function testASetThatOnlyMovesTheSelectedTextIsAuditedAgainstTheDerivedWash(): void {
		$pairs = (new SettableContrastPairs())->pairs([
			'--nldesign-color-primary' => '#154273',
			'--nldesign-color-background' => '#ffffff',
			'--nldesign-nc-color-text-selection' => '#1a1a1a',
		]);

		$this->assertCount(expectedCount: 1, haystack: $pairs);
		$this->assertSame(expected: 'selection', actual: $pairs[0]['pair']);
		$this->assertGreaterThan(minimum: 4.5, actual: (float)$pairs[0]['ratio'], message: 'dark text on a 20% navy wash passes');
		$this->assertTrue(condition: $pairs[0]['passes']);
	}

	/**
	 * A pale highlight under dark text fails and names both tokens.
	 *
	 * @return void
	 */
	public function testAPaleHighlightUnderDarkTextFailsAndNamesBothTokens(): void {
		$pairs = (new SettableContrastPairs())->pairs([
			'--nldesign-color-text' => '#1a1a1a',
			'--nldesign-nc-color-mark' => '#222222',
		]);

		$this->assertCount(expectedCount: 1, haystack: $pairs);
		$this->assertLessThan(maximum: 4.5, actual: (float)$pairs[0]['ratio']);
		$this->assertFalse(condition: $pairs[0]['passes']);
		$this->assertSame(expected: '--nldesign-color-text', actual: $pairs[0]['foreground']);
		$this->assertSame(expected: '--nldesign-nc-color-mark', actual: $pairs[0]['background']);
	}

	/**
	 * A set that moves the Ask accent is audited for the selected tab and for the row.
	 *
	 * @return void
	 */
	public function testASetThatMovesTheAskAccentIsAuditedForTheTabAndTheRow(): void {
		$pairs = (new SettableContrastPairs())->pairs([
			'--nldesign-color-background' => '#ffffff',
			'--nldesign-color-primary-text' => '#ffffff',
			'--thematiq-search-ask-accent' => '#5b3fa8',
		]);

		$this->assertSame(expected: ['search-ask-button', 'search-ask-link'], actual: array_column($pairs, 'pair'));
		$this->assertSame(expected: 7.72, actual: $pairs[0]['ratio']);
		$this->assertSame(expected: '--nldesign-color-primary-text', actual: $pairs[0]['foreground']);
		$this->assertTrue(condition: $pairs[0]['passes']);
		$this->assertSame(expected: 7.72, actual: $pairs[1]['ratio']);
		$this->assertTrue(condition: $pairs[1]['passes']);
	}

	/**
	 * A pale Ask accent fails both pairs, and its own text token is the one named.
	 *
	 * @return void
	 */
	public function testAPaleAskAccentFailsBothPairs(): void {
		$pairs = (new SettableContrastPairs())->pairs([
			'--nldesign-color-background' => '#ffffff',
			'--thematiq-search-ask-accent' => '#c9b8f0',
			'--thematiq-search-ask-accent-text' => '#ffffff',
		]);

		$this->assertFalse(condition: $pairs[0]['passes']);
		$this->assertFalse(condition: $pairs[1]['passes']);
		$this->assertSame(expected: '--thematiq-search-ask-accent-text', actual: $pairs[0]['foreground']);
	}

	/**
	 * A set that declares neither side is not reported.
	 *
	 * @return void
	 */
	public function testASetThatDeclaresNeitherSideIsNotReported(): void {
		$this->assertSame(expected: [], actual: (new SettableContrastPairs())->pairs(['--nldesign-color-primary' => '#154273']));
	}
	/**
	 * Golden: the reported pairs for each combination of the two settable colours, recorded before the split.
	 *
	 * @return void
	 */
	public function testEveryCombinationGolden(): void {
		$pairs = new SettableContrastPairs();
		$base = ['--nldesign-color-background' => '#fafafa', '--nldesign-color-text' => '#111111', '--nldesign-color-primary' => '#e17000'];
		$out = [];
		foreach ([[], ['--nldesign-nc-color-text-selection' => '#000000'], ['--nldesign-nc-color-mark' => '#ffef00'], ['--nldesign-nc-color-text-selection' => '#ffffff', '--nldesign-nc-color-mark' => 'not a colour']] as $settable) {
			$out[] = $pairs->pairs($settable + $base);
			$out[] = $pairs->pairs($settable);
		}

		$this->assertSame(expected: '5add7be148ad186d', actual: substr(hash('sha256', (string)json_encode($out)), 0, 16), message: (string)json_encode($out));
	}

	/**
	 * A primary the contrast service cannot read is measured as given, not as a wash.
	 *
	 * @return void
	 */
	public function testAnUnreadablePrimaryIsMeasuredAsGiven(): void {
		$contrast = $this->createMock(type: ContrastService::class);
		$contrast->method('parseColor')->with('var(--brand)')->willReturn(null);
		$contrast->expects($this->once())->method('measure')
			->with('#1a1a1a', 'var(--brand)', '#ffffff')
			->willReturn(null);

		$pairs = (new SettableContrastPairs(contrast: $contrast))->pairs([
			'--nldesign-color-primary' => 'var(--brand)',
			'--nldesign-nc-color-text-selection' => '#1a1a1a',
		]);

		$this->assertCount(expectedCount: 1, haystack: $pairs);
		$this->assertNull(actual: $pairs[0]['ratio']);
		$this->assertFalse(condition: $pairs[0]['passes']);
	}
}
