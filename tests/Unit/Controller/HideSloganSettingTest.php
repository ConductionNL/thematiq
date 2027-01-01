<?php

/**
 * Unit tests for the hide-slogan endpoint's route and authorization.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/hide-slogan/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use PHPUnit\Framework\TestCase;

/**
 * The slogan toggle is an admin-only POST; the storing itself is covered by
 * SettingsControllerEndpointsTest's toggle tests.
 */
class HideSloganSettingTest extends TestCase {

	/**
	 * The slogan route is a POST mapped to settings#setSloganSetting.
	 *
	 * Proves scenario "Route registration".
	 *
	 * @return void
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-route-registration
	 */
	public function testTheSloganRouteIsAPostToTheSettingsController(): void {
		$routes = (require __DIR__.'/../../../appinfo/routes.php')['routes'];
		$found = array_values(array_filter($routes, static fn (array $route): bool => $route['url'] === '/settings/slogan'));

		$this->assertCount(expectedCount: 1, haystack: $found);
		$this->assertSame(expected: 'settings#setSloganSetting', actual: $found[0]['name']);
		$this->assertSame(expected: 'POST', actual: $found[0]['verb']);
	}//end testTheSloganRouteIsAPostToTheSettingsController()

	/**
	 * The slogan endpoint is bound to the admin settings class and opens to nobody else.
	 *
	 * Proves scenario "Non-admin access denied".
	 *
	 * @return void
	 * @spec openspec/specs/hide-slogan/spec.md#scenario-non-admin-access-denied
	 */
	public function testTheSloganEndpointIsAdminOnly(): void {
		$method = new \ReflectionMethod(SettingsController::class, 'setSloganSetting');
		$authorized = $method->getAttributes(AuthorizedAdminSetting::class);

		$this->assertCount(expectedCount: 1, haystack: $authorized);
		$this->assertSame(expected: Admin::class, actual: $authorized[0]->getArguments()[0]);
		$this->assertCount(expectedCount: 0, haystack: $method->getAttributes(NoAdminRequired::class));
		$this->assertCount(expectedCount: 0, haystack: $method->getAttributes(PublicPage::class));
	}//end testTheSloganEndpointIsAdminOnly()
}//end class
