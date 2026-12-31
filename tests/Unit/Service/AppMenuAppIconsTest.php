<?php

/**
 * Unit tests for AppMenuAppIcons, the cleaner of the `app_icons` block of an
 * `app_menu` that keeps only valid app ids and plain SVG path data.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-give-an-app-its-own-icon-in-the-apps-menu
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuAppIcons;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * An icon survives only with a valid app id and path; a stroke only within its range.
 */
class AppMenuAppIconsTest extends TestCase {

	/**
	 * A value that is not a list of rows keeps nothing.
	 *
	 * @return void
	 */
	public function testAValueThatIsNotAnArrayKeepsNothing(): void {
		$this->assertSame([], AppMenuAppIcons::clean(value: 'M0 0'));
		$this->assertSame([], AppMenuAppIcons::clean(value: null));
	}//end testAValueThatIsNotAnArrayKeepsNothing()

	/**
	 * A valid row is kept, with its stroke when the stroke is in range.
	 *
	 * @return void
	 */
	public function testAValidIconKeepsItsPathAndStroke(): void {
		$icons = AppMenuAppIcons::clean(value: ['files' => ['path' => 'M12 2L2 22h20Z', 'stroke' => 2]]);

		$this->assertSame(['files' => ['path' => 'M12 2L2 22h20Z', 'stroke' => 2.0]], $icons);
		$this->assertIsFloat($icons['files']['stroke']);
	}//end testAValidIconKeepsItsPathAndStroke()

	/**
	 * Without a stroke the icon is filled, so no stroke key is written.
	 *
	 * @return void
	 */
	public function testAnIconWithoutAStrokeHasNoStrokeKey(): void {
		$icons = AppMenuAppIcons::clean(value: ['external-wiki' => ['path' => 'M0 0h24v24H0z']]);

		$this->assertSame(['external-wiki' => ['path' => 'M0 0h24v24H0z']], $icons);
	}//end testAnIconWithoutAStrokeHasNoStrokeKey()

	/**
	 * A stroke outside 0.5 to 4.0, or not a number, is dropped but the icon stays.
	 *
	 * @param mixed $stroke The written stroke.
	 *
	 * @return void
	 */
	#[DataProvider('badStrokes')]
	public function testAStrokeOutOfRangeIsDroppedAndTheIconStays(mixed $stroke): void {
		$icons = AppMenuAppIcons::clean(value: ['mail' => ['path' => 'M1 1', 'stroke' => $stroke]]);

		$this->assertSame(['mail' => ['path' => 'M1 1']], $icons);
	}//end testAStrokeOutOfRangeIsDroppedAndTheIconStays()

	/**
	 * Strokes that are too thin, too thick or not numeric.
	 *
	 * @return array<string, array{0: mixed}>
	 */
	public static function badStrokes(): array {
		return [
			'too thin'  => [0.4],
			'too thick' => [4.1],
			'a string'  => ['2'],
			'null'      => [null],
		];
	}//end badStrokes()

	/**
	 * The ends of the stroke range are allowed.
	 *
	 * @return void
	 */
	public function testTheStrokeRangeEndsAreAllowed(): void {
		$icons = AppMenuAppIcons::clean(
			value: [
				'thin'  => ['path' => 'M1 1', 'stroke' => 0.5],
				'thick' => ['path' => 'M1 1', 'stroke' => 4.0],
			]
		);

		$this->assertSame(0.5, $icons['thin']['stroke']);
		$this->assertSame(4.0, $icons['thick']['stroke']);
	}//end testTheStrokeRangeEndsAreAllowed()

	/**
	 * A row that is not an array, or an id that is not an app id, is dropped.
	 *
	 * @return void
	 */
	public function testAnInvalidIdOrRowIsDropped(): void {
		$icons = AppMenuAppIcons::clean(
			value: [
				'Files'     => ['path' => 'M1 1'],
				'a b'       => ['path' => 'M1 1'],
				''          => ['path' => 'M1 1'],
				'notarray'  => 'M1 1',
				'ok-app_1'  => ['path' => 'M1 1'],
				7           => ['path' => 'M1 1'],
			]
		);

		// An integer key is not an app id string, so it is dropped as well.
		$this->assertSame(['ok-app_1'], array_keys($icons));
	}//end testAnInvalidIdOrRowIsDropped()

	/**
	 * An app id longer than 64 characters is dropped, 64 is kept.
	 *
	 * @return void
	 */
	public function testAnAppIdOfMoreThanSixtyFourCharactersIsDropped(): void {
		$long  = str_repeat('a', 65);
		$exact = str_repeat('a', 64);

		$icons = AppMenuAppIcons::clean(value: [$long => ['path' => 'M1 1'], $exact => ['path' => 'M1 1']]);

		$this->assertSame([$exact], array_keys($icons));
	}//end testAnAppIdOfMoreThanSixtyFourCharactersIsDropped()

	/**
	 * Path data that could be markup, is empty, or is missing drops the icon.
	 *
	 * @param mixed $path The written path.
	 *
	 * @return void
	 */
	#[DataProvider('badPaths')]
	public function testAPathThatIsNotPlainPathDataDropsTheIcon(mixed $path): void {
		$this->assertSame([], AppMenuAppIcons::clean(value: ['files' => ['path' => $path]]));
	}//end testAPathThatIsNotPlainPathDataDropsTheIcon()

	/**
	 * Paths a person must not be able to store.
	 *
	 * @return array<string, array{0: mixed}>
	 */
	public static function badPaths(): array {
		return [
			'markup'     => ['M0 0"><script>alert(1)</script>'],
			'a quote'    => ['M0 0" onload="x'],
			'empty'      => [''],
			'a number'   => [12],
			'null'       => [null],
			'a letter'   => ['M0 0 X5'],
			'too long'   => ['M' . str_repeat('1', AppMenuAppIcons::MAX_PATH)],
		];
	}//end badPaths()

	/**
	 * A path of exactly the longest length is kept.
	 *
	 * @return void
	 */
	public function testAPathOfExactlyTheLongestLengthIsKept(): void {
		$path = 'M' . str_repeat('1', (AppMenuAppIcons::MAX_PATH - 1));

		$icons = AppMenuAppIcons::clean(value: ['files' => ['path' => $path]]);

		$this->assertSame($path, $icons['files']['path']);
	}//end testAPathOfExactlyTheLongestLengthIsKept()

	/**
	 * A row without a path key is dropped.
	 *
	 * @return void
	 */
	public function testARowWithoutAPathIsDropped(): void {
		$this->assertSame([], AppMenuAppIcons::clean(value: ['files' => ['stroke' => 2]]));
	}//end testARowWithoutAPathIsDropped()

	/**
	 * No more than the maximum number of icons is kept, the first ones.
	 *
	 * @return void
	 */
	public function testNoMoreThanTheMaximumNumberOfIconsIsKept(): void {
		$rows = [];
		for ($i = 0; $i < (AppMenuAppIcons::MAX + 10); $i++) {
			$rows['app' . $i] = ['path' => 'M1 1'];
		}

		$icons = AppMenuAppIcons::clean(value: $rows);

		$this->assertCount(AppMenuAppIcons::MAX, $icons);
		$this->assertArrayHasKey('app0', $icons);
		$this->assertArrayNotHasKey('app' . AppMenuAppIcons::MAX, $icons);
	}//end testNoMoreThanTheMaximumNumberOfIconsIsKept()

	/**
	 * Invalid rows do not use up the maximum.
	 *
	 * @return void
	 */
	public function testInvalidRowsDoNotCountTowardsTheMaximum(): void {
		$rows = [];
		for ($i = 0; $i < 20; $i++) {
			$rows['BAD' . $i] = ['path' => 'M1 1'];
		}

		for ($i = 0; $i < AppMenuAppIcons::MAX; $i++) {
			$rows['app' . $i] = ['path' => 'M1 1'];
		}

		$this->assertCount(AppMenuAppIcons::MAX, AppMenuAppIcons::clean(value: $rows));
	}//end testInvalidRowsDoNotCountTowardsTheMaximum()
}//end class
