<?php

/**
 * Unit tests for FontStylesheet, a stylesheet under css/ and the app root its paths are relative to.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-font-is-redistributable-only-under-a-stated-licence
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\FontStylesheet;
use PHPUnit\Framework\TestCase;

/**
 * The directory is the stylesheet's own folder, relative to the app root.
 */
class FontStylesheetTest extends TestCase {

	/**
	 * A stylesheet in a nested folder gives that folder without the app root.
	 *
	 * @return void
	 */
	public function testDirectoryIsRelativeToTheAppRoot(): void {
		$stylesheet = new FontStylesheet(appPath: '/var/www/apps/thematiq', path: '/var/www/apps/thematiq/css/fonts/marianne.css');

		$this->assertSame(expected: 'css/fonts', actual: $stylesheet->directory());
	}

	/**
	 * A stylesheet directly under css/ gives css.
	 *
	 * @return void
	 */
	public function testDirectoryOfAStylesheetDirectlyUnderCss(): void {
		$stylesheet = new FontStylesheet(appPath: '/srv/app', path: '/srv/app/css/fonts.css');

		$this->assertSame(expected: 'css', actual: $stylesheet->directory());
	}

	/**
	 * The app root and path are exposed as given.
	 *
	 * @return void
	 */
	public function testExposesTheAppRootAndPath(): void {
		$stylesheet = new FontStylesheet(appPath: '/srv/app', path: '/srv/app/css/a.css');

		$this->assertSame(expected: '/srv/app', actual: $stylesheet->appPath);
		$this->assertSame(expected: '/srv/app/css/a.css', actual: $stylesheet->path);
	}
}
