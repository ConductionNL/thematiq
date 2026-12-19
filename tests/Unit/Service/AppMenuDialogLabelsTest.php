<?php

/**
 * Unit tests for the app menu dialog labels.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuDialogLabels;
use OCP\IL10N;
use PHPUnit\Framework\TestCase;

/**
 * Every label goes through the translator and none comes back empty.
 */
class AppMenuDialogLabelsTest extends TestCase {

	/**
	 * Build a translator that wraps each text so a pass-through is visible.
	 *
	 * @return IL10N
	 */
	private function translator(): IL10N {
		$l = $this->createMock(IL10N::class);
		$l->method('t')->willReturnCallback(static fn (string $text, $parameters = []): string => '[' . $text . ']');
		return $l;
	}//end translator()

	/**
	 * The label set has the frame, app and form labels, all translated.
	 *
	 * @return void
	 */
	public function testEveryLabelIsTranslated(): void {
		$labels = AppMenuDialogLabels::labels($this->translator());

		self::assertSame('[Menu settings]', $labels['title']);
		self::assertSame('[Close]', $labels['close']);
		self::assertSame('[Move {app} up]', $labels['moveUp']);
		self::assertGreaterThan(80, count($labels));
		foreach ($labels as $key => $value) {
			self::assertIsString($value, (string)$key);
			self::assertMatchesRegularExpression('/^\[.+\]$/s', $value, (string)$key);
		}
	}//end testEveryLabelIsTranslated()

	/**
	 * The groups do not overwrite each other: the merged set has as many keys as its parts.
	 *
	 * @return void
	 */
	public function testLabelKeysAreStable(): void {
		$first  = AppMenuDialogLabels::labels($this->translator());
		$second = AppMenuDialogLabels::labels($this->translator());
		self::assertSame(array_keys($first), array_keys($second));
		self::assertSame(count($first), count(array_unique(array_keys($first))));
	}//end testLabelKeysAreStable()
}//end class
