<?php

/**
 * Tests for the line icons of the external apps' icon library.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuExternalApp;
use PHPUnit\Framework\TestCase;

/**
 * The library offers line icons and draws them as a line.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */
final class AppMenuExternalAppLineIconsTest extends TestCase {

	/**
	 * Each line icon is in the library with its path and is drawn as a line.
	 *
	 * @return void
	 */
	public function testLineIconsAreInTheLibraryAndDrawnAsALine(): void {
		$icons = AppMenuExternalApp::icons();
		$stroke = AppMenuExternalApp::strokeIcons();
		foreach (['shield-line', 'person-line'] as $name) {
			$this->assertSame(expected: AppMenuExternalApp::LINE_ICONS[$name], actual: $icons[$name]);
			$this->assertContains(needle: $name, haystack: $stroke);
		}
	}//end testLineIconsAreInTheLibraryAndDrawnAsALine()

	/**
	 * The filled library icons stay filled.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-filled-icons-stay-filled
	 */
	public function testFilledIconsStayFilled(): void {
		$stroke = AppMenuExternalApp::strokeIcons();
		$this->assertNotContains(needle: 'shield', haystack: $stroke);
		$this->assertNotContains(needle: 'people', haystack: $stroke);
	}//end testFilledIconsStayFilled()
}//end class
