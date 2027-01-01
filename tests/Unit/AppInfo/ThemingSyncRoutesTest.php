<?php

/**
 * The theming sync routes: where they point and who may call them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\AppInfo
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * Reads the real appinfo/routes.php and the controller's attributes.
 *
 * @spec openspec/specs/theming-sync/spec.md
 */
class ThemingSyncRoutesTest extends TestCase {

	/**
	 * The route names registered for one URL, by verb.
	 *
	 * @param string $url The route URL.
	 *
	 * @return array<string, string> Verb to route name.
	 */
	private function routesAt(string $url): array {
		$routes = require __DIR__ . '/../../../appinfo/routes.php';

		$found = [];
		foreach ($routes['routes'] as $route) {
			if ($route['url'] === $url) {
				$found[$route['verb']] = $route['name'];
			}
		}

		return $found;
	}//end routesAt()

	/**
	 * Scenarios: GET theming route, POST theming route. Each verb maps to its controller method and nothing else.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-get-theming-route
	 * @spec openspec/specs/theming-sync/spec.md#scenario-post-theming-route
	 *
	 * @return void
	 */
	public function testTheThemingUrlMapsGetAndPostToTheirMethods(): void {
		$this->assertSame(
			expected: ['GET' => 'settings#getThemingValues', 'POST' => 'settings#updateThemingValues'],
			actual: $this->routesAt(url: '/settings/theming')
		);
	}//end testTheThemingUrlMapsGetAndPostToTheirMethods()

	/**
	 * Scenarios: Both routes admin-only, Non-admin access denied. Both controller methods carry the admin-setting
	 * attribute for the Thematiq admin section, which is what makes Nextcloud refuse a non-admin.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-both-routes-admin-only
	 * @spec openspec/specs/theming-sync/spec.md#scenario-non-admin-access-denied
	 *
	 * @return void
	 * @spec openspec/specs/theming-sync-dialog/spec.md#scenario-unauthenticated-access-denied
	 */
	public function testBothThemingMethodsAreAdminOnly(): void {
		foreach (['getThemingValues', 'updateThemingValues'] as $method) {
			$attributes = (new ReflectionMethod(SettingsController::class, $method))->getAttributes(AuthorizedAdminSetting::class);

			$this->assertCount(expectedCount: 1, haystack: $attributes, message: $method);
			$this->assertSame(expected: Admin::class, actual: $attributes[0]->newInstance()->getSettings(), message: $method);
		}
	}//end testBothThemingMethodsAreAdminOnly()
}//end class
