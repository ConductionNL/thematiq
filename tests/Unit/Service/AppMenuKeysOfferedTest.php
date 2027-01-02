<?php

/**
 * Tests for the fleet apps a person can open, as OpenProject's app menu gets them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq\Tests
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuKeys;
use OCP\INavigationManager;
use PHPUnit\Framework\TestCase;

/**
 * The offered list is the person's own navigation entries that belong to the fleet.
 *
 * @spec openspec/changes/app-menu-pins-shared-bar/design.md#6-the-fleet-apps-in-openprojects-app-menu
 */
final class AppMenuKeysOfferedTest extends TestCase {

	/**
	 * Fleet apps only, in the order of the menu, by the entry's name and its path without the host.
	 *
	 * @return void
	 */
	public function testOnlyFleetAppsAreOfferedWithTheirNameAndPath(): void {
		$navigation = $this->createMock(type: INavigationManager::class);
		$navigation->method('getAll')->with(INavigationManager::TYPE_APPS)->willReturn([
			['id' => 'files', 'name' => 'Files', 'href' => 'https://cloud.example/apps/files/'],
			['id' => 'pipelinq', 'name' => 'Pipelinq', 'href' => 'https://cloud.example/index.php/apps/pipelinq/'],
			['id' => 'dossiq', 'name' => 'Dossiq', 'href' => '/apps/dossiq/'],
		]);

		$this->assertSame(
			expected: [
				['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/'],
				['app' => 'dossiq', 'name' => 'Dossiq', 'path' => '/apps/dossiq/'],
			],
			actual: (new AppMenuKeys(navigation: $navigation))->offered()
		);
	}//end testOnlyFleetAppsAreOfferedWithTheirNameAndPath()

	/**
	 * An entry that links elsewhere or has no name is left out.
	 *
	 * @return void
	 */
	public function testAnEntryThatLeavesTheAppOrHasNoNameIsLeftOut(): void {
		$navigation = $this->createMock(type: INavigationManager::class);
		$navigation->method('getAll')->willReturn([
			['id' => 'pipelinq', 'name' => 'Pipelinq', 'href' => 'https://other.example/crm'],
			['id' => 'dossiq', 'name' => ' ', 'href' => '/apps/dossiq/'],
		]);

		$this->assertSame(expected: [], actual: (new AppMenuKeys(navigation: $navigation))->offered());
	}//end testAnEntryThatLeavesTheAppOrHasNoNameIsLeftOut()
}//end class
