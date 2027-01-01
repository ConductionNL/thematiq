<?php

/**
 * The token sets the app ships and the routes and auth posture of the endpoints that list and set them.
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

/**
 * Reads the real token-sets.json, css/tokens/ and appinfo/routes.php.
 *
 * @spec openspec/specs/token-sets/spec.md
 */
class ShippedTokenSetsTest extends TestCase {

	/**
	 * The app root.
	 *
	 * @return string The path without a trailing slash.
	 */
	private function root(): string {
		return dirname(__DIR__, 3);
	}//end root()

	/**
	 * The ids of the CSS files in css/tokens/.
	 *
	 * @return array<int, string> The file names without extension.
	 */
	private function cssIds(): array {
		$ids = [];
		$files = glob($this->root() . '/css/tokens/*.css');
		foreach ($files as $file) {
			$ids[] = basename($file, '.css');
		}

		return $ids;
	}//end cssIds()

	/**
	 * The manifest entries.
	 *
	 * @return array<int, array<string, mixed>> The entries.
	 */
	private function manifest(): array {
		$entries = json_decode((string)file_get_contents($this->root() . '/token-sets.json'), true);
		$this->assertIsArray(actual: $entries);

		return $entries;
	}//end manifest()

	/**
	 * The documented organisations and the base sets all ship, and there are at least forty.
	 *
	 * @return void
	 */
	public function testTheRequiredSetsAreShipped(): void {
		$css = $this->cssIds();
		$required = [
			'rijkshuisstijl', 'amsterdam', 'utrecht', 'rotterdam', 'denhaag', 'nextcloud', 'lasuite',
			'groningen', 'nijmegen', 'leiden', 'tilburg', 'zwolle', 'haarlem', 'duo', 'vng',
		];

		$this->assertSame(expected: [], actual: array_values(array_diff($required, $css)));
		$this->assertGreaterThanOrEqual(minimum: 40, actual: count($css));
	}//end testTheRequiredSetsAreShipped()

	/**
	 * Every manifest entry has an id matching a CSS file and a name and description; a file without an entry gets an auto name.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-manifest-entry-with-full-metadata
	 */
	public function testEveryManifestEntryHasItsFileAndItsFields(): void {
		$css = $this->cssIds();
		$ids = [];
		foreach ($this->manifest() as $entry) {
			$this->assertMatchesRegularExpression(pattern: '/^[a-z0-9]+(-[a-z0-9]+)*$/', string: (string)($entry['id'] ?? ''));
			$this->assertIsString(actual: $entry['name'] ?? null, message: 'name of ' . $entry['id']);
			$this->assertNotSame(expected: '', actual: $entry['name']);
			$this->assertIsString(actual: $entry['description'] ?? null, message: 'description of ' . $entry['id']);
			$this->assertContains(needle: $entry['id'], haystack: $css, message: 'no CSS file for ' . $entry['id']);
			$ids[] = $entry['id'];
		}

		$this->assertSame(expected: array_values(array_unique($ids)), actual: $ids, message: 'an id is listed twice');
		$this->assertGreaterThan(minimum: 0, actual: count($ids));
	}//end testEveryManifestEntryHasItsFileAndItsFields()

	/**
	 * Listing, setting and previewing token sets are mapped to the settings controller.
	 *
	 * @return void
	 * @spec openspec/specs/token-sets/spec.md#scenario-list-token-sets-route
	 * @spec openspec/specs/token-sets/spec.md#scenario-set-active-token-set-route
	 * @spec openspec/specs/token-sets/spec.md#scenario-token-set-preview-route
	 */
	public function testTheTokenSetRoutesAreMapped(): void {
		$routes = (require $this->root() . '/appinfo/routes.php')['routes'];
		$map = [];
		foreach ($routes as $route) {
			$map[$route['verb'] . ' ' . $route['url']] = $route['name'];
		}

		$this->assertSame(expected: 'settings#getAvailableTokenSets', actual: $map['GET /settings/tokensets'] ?? null);
		$this->assertSame(expected: 'settings#setTokenSet', actual: $map['POST /settings/tokenset'] ?? null);
		$this->assertSame(expected: 'settings#getTokenSetPreview', actual: $map['GET /settings/tokenset-preview/{tokenSetId}'] ?? null);
	}//end testTheTokenSetRoutesAreMapped()

	/**
	 * The three endpoints are admin-only: only the delegated admin setting may call them.
	 *
	 * @return void
	 */
	public function testTheTokenSetEndpointsAreAdminOnly(): void {
		foreach (['getAvailableTokenSets', 'setTokenSet', 'getTokenSetPreview'] as $method) {
			$reflection = new \ReflectionMethod(SettingsController::class, $method);
			$attributes = $reflection->getAttributes(AuthorizedAdminSetting::class);

			$this->assertCount(expectedCount: 1, haystack: $attributes, message: $method . '() must carry #[AuthorizedAdminSetting]');
			$this->assertSame(expected: Admin::class, actual: $attributes[0]->getArguments()['settings'] ?? $attributes[0]->getArguments()[0]);
			$this->assertEmpty(actual: $reflection->getAttributes(\OCP\AppFramework\Http\Attribute\NoAdminRequired::class));
			$this->assertEmpty(actual: $reflection->getAttributes(\OCP\AppFramework\Http\Attribute\PublicPage::class));
		}
	}//end testTheTokenSetEndpointsAreAdminOnly()
}//end class
