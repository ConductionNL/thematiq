<?php

/**
 * AppMenuService's two stylesheet seams hand their file to `\OCP\Util` unchanged.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * The stylesheet seams the other AppMenuService tests mock away. The script seam needs a stand-in
 * server, so it is in {@see ScriptSeamsEmitTest}.
 */
#[CoversClass(AppMenuService::class)]
class AppMenuServiceEmitTest extends TestCase {

	/**
	 * The service, built without its collaborators: the seams use none.
	 *
	 * @var AppMenuService
	 */
	private AppMenuService $service;

	/**
	 * Load the recording `\OC_Util` double and reset it.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		if (class_exists('OC_Util', false) === false) {
			require_once __DIR__ . '/../../doubles/OC_Util.php';
		}

		if (defined('OC_Util::THEMATIQ_TEST_DOUBLE') === false) {
			$this->markTestSkipped(message: 'A server provides the real OC_Util.');
		}

		\OC_Util::$styles = [];
		\OC_Util::$headers = [];
		$this->service = (new ReflectionClass(AppMenuService::class))->newInstanceWithoutConstructor();
	}//end setUp()

	/**
	 * Call a protected seam.
	 *
	 * @param string $method The seam.
	 *
	 * @return void
	 */
	private function call(string $method): void {
		(new ReflectionClass(AppMenuService::class))->getMethod($method)->invoke($this->service);
	}//end call()

	/**
	 * The workplace menu's look is css/app-menu.css of this app.
	 *
	 * @return void
	 */
	public function testTheMenuStyleIsTheAppMenuStylesheet(): void {
		$this->call(method: 'emitMenuStyle');

		$this->assertSame(expected: [['thematiq', AppMenuService::SCRIPT, false]], actual: \OC_Util::$styles);
		$this->assertSame(expected: [], actual: \OC_Util::$headers);
	}//end testTheMenuStyleIsTheAppMenuStylesheet()

	/**
	 * Leaving the contacts menu out is css/top-bar-no-contacts.css of this app.
	 *
	 * @return void
	 */
	public function testTheNoContactsStyleIsItsOwnStylesheet(): void {
		$this->call(method: 'emitNoContactsStyle');

		$this->assertSame(expected: [['thematiq', 'top-bar-no-contacts', false]], actual: \OC_Util::$styles);
	}//end testTheNoContactsStyleIsItsOwnStylesheet()
}//end class
