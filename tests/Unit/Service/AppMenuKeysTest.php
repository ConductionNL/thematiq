<?php

/**
 * Unit tests for AppMenuKeys: the app keys the navigation and the external apps know.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <dev@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\INavigationManager;
use PHPUnit\Framework\TestCase;

/**
 * Tests the known keys: entry ids, the app slug of each link, and the external apps.
 */
class AppMenuKeysTest extends TestCase {
	/**
	 * Build a navigation manager that lists the given app entries.
	 *
	 * @param array<int, array<string, string>> $entries The navigation entries.
	 *
	 * @return INavigationManager
	 */
	private function navigation(array $entries): INavigationManager {
		$navigation = $this->createMock(type: INavigationManager::class);
		$navigation->method('getAll')->with(INavigationManager::TYPE_APPS)->willReturn($entries);

		return $navigation;
	}//end navigation()

	/**
	 * An entry contributes its id and the app slug of its link, without duplicates or empties.
	 *
	 * @return void
	 */
	public function testEntryIdAndSlugAreKnownOnce(): void {
		$keys = new AppMenuKeys(navigation: $this->navigation(entries: [
			['id' => 'files', 'href' => '/index.php/apps/files/'],
			['id' => 'mail', 'href' => '/index.php/apps/mail/inbox'],
			['id' => '', 'href' => '/settings'],
			['id' => 'files', 'href' => '/index.php/apps/files/'],
		]));

		$this->assertSame(expected: ['files', 'mail'], actual: $keys->known());
	}//end testEntryIdAndSlugAreKnownOnce()

	/**
	 * The slug of a link is known even when the entry id differs from it.
	 *
	 * @return void
	 */
	public function testLinkSlugDiffersFromId(): void {
		$keys = new AppMenuKeys(navigation: $this->navigation(entries: [['id' => 'dashboard', 'href' => '/apps/dashboard_app/']]));

		$this->assertSame(expected: ['dashboard', 'dashboard_app'], actual: $keys->known());
	}//end testLinkSlugDiffersFromId()

	/**
	 * External apps from the effective settings add their own prefixed keys.
	 *
	 * @return void
	 */
	public function testExternalAppsAddPrefixedKeys(): void {
		$settings = $this->createMock(type: AppMenuSettings::class);
		$settings->method('effective')->with('u1')->willReturn(['externalApps' => [['id' => 'wiki'], ['id' => 'crm']]]);
		$keys = new AppMenuKeys(navigation: $this->navigation(entries: [['id' => 'files']]), settings: $settings);

		$this->assertSame(expected: ['files', 'external-wiki', 'external-crm'], actual: $keys->known(userId: 'u1'));
	}//end testExternalAppsAddPrefixedKeys()
}//end class
