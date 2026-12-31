<?php

/**
 * Unit tests for ThemeImageCore, which hands an image to core and records its mime type.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ThemeImageCore;
use OCA\Theming\ImageManager;
use OCA\Theming\ThemingDefaults;
use PHPUnit\Framework\TestCase;

/**
 * An image core takes is stored with its mime type; one core refuses leaves the slot alone.
 */
class ThemeImageCoreTest extends TestCase {

	/**
	 * Core takes the image: the mime type it answers is saved under the slot's own key.
	 *
	 * @return void
	 */
	public function testStoreRecordsTheMimeTypeCoreAnswers(): void {
		$images = $this->createMock(type: ImageManager::class);
		$images->expects($this->once())
			->method(constraint: 'updateImage')
			->with('logo', '/tmp/logo.png')
			->willReturn('image/png');
		$defaults = $this->createMock(type: ThemingDefaults::class);
		$defaults->expects($this->once())
			->method(constraint: 'set')
			->with('logoMime', 'image/png');

		$stored = (new ThemeImageCore(imageManager: $images, themingDefaults: $defaults))->store(
			imageKey: 'logo',
			tmpFile: '/tmp/logo.png',
		);

		$this->assertTrue(condition: $stored);
	}

	/**
	 * Core refuses the image: nothing is recorded and the call answers false instead of throwing.
	 *
	 * @return void
	 */
	public function testStoreAnswersFalseAndRecordsNothingWhenCoreRefuses(): void {
		$images = $this->createStub(type: ImageManager::class);
		$images->method(constraint: 'updateImage')->willThrowException(new \Exception('no SVG support'));
		$defaults = $this->createMock(type: ThemingDefaults::class);
		$defaults->expects($this->never())->method(constraint: 'set');

		$stored = (new ThemeImageCore(imageManager: $images, themingDefaults: $defaults))->store(
			imageKey: 'favicon',
			tmpFile: '/tmp/favicon.svg',
		);

		$this->assertFalse(condition: $stored);
	}
}
