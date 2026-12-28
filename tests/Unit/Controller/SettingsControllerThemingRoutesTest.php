<?php

/**
 * The theming sync routes and who may call them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Controller
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * The theming values are read with GET and written with POST on the same URL,
 * and both controller methods are limited to admins by the
 * AuthorizedAdminSetting attribute naming the Thematiq admin settings.
 */
class SettingsControllerThemingRoutesTest extends TestCase {

	/**
	 * The controller method a verb on /settings/theming is mapped to.
	 *
	 * @param string $verb The HTTP verb.
	 *
	 * @return string|null The route name, or null when the verb is not routed.
	 */
	private function routeNameFor(string $verb): ?string {
		$routes = require __DIR__ . '/../../../appinfo/routes.php';
		foreach ($routes['routes'] as $route) {
			if ($route['url'] === '/settings/theming' && $route['verb'] === $verb) {
				return $route['name'];
			}
		}

		return null;
	}//end routeNameFor()

	/**
	 * Whether a controller method carries the admin-setting attribute for the Thematiq panel.
	 *
	 * @param string $method The controller method.
	 *
	 * @return bool True when the attribute names the Thematiq admin settings.
	 */
	private function isAdminOnly(string $method): bool {
		$attributes = (new ReflectionMethod(SettingsController::class, $method))->getAttributes(AuthorizedAdminSetting::class);
		foreach ($attributes as $attribute) {
			if ($attribute->newInstance()->getSettings() === Admin::class) {
				return true;
			}
		}

		return false;
	}//end isAdminOnly()

	/**
	 * GET /settings/theming reads the values.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-get-theming-route
	 *
	 * @return void
	 */
	public function testGetIsMappedToTheReader(): void {
		$this->assertSame(expected: 'settings#getThemingValues', actual: $this->routeNameFor(verb: 'GET'));
	}//end testGetIsMappedToTheReader()

	/**
	 * POST /settings/theming applies the values.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-post-theming-route
	 *
	 * @return void
	 */
	public function testPostIsMappedToTheWriter(): void {
		$this->assertSame(expected: 'settings#updateThemingValues', actual: $this->routeNameFor(verb: 'POST'));
	}//end testPostIsMappedToTheWriter()

	/**
	 * Both methods are limited to admins, so a non-admin is turned away by Nextcloud.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-both-routes-admin-only
	 * @spec openspec/specs/theming-sync/spec.md#scenario-non-admin-access-denied
	 *
	 * @return void
	 */
	public function testBothMethodsAreLimitedToAdmins(): void {
		$this->assertTrue(condition: $this->isAdminOnly(method: 'getThemingValues'));
		$this->assertTrue(condition: $this->isAdminOnly(method: 'updateThemingValues'));
	}//end testBothMethodsAreLimitedToAdmins()
}//end class
