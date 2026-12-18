<?php

/**
 * Unit tests for AppConfigManifest.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppConfigManifest;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the app-config manifest.
 */
#[CoversClass(AppConfigManifest::class)]
class AppConfigManifestTest extends TestCase {

	/**
	 * A stored manifest is decoded; one that is not a JSON object reads as empty.
	 *
	 * @return void
	 */
	public function testReadDecodesOrGivesEmpty(): void {
		$stored = ['good' => '{"a":{"name":"A"}}', 'bad' => 'not json'];
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(static fn (string $app, string $key, $default = '') => ($stored[$key] ?? $default));

		$this->assertSame(expected: ['a' => ['name' => 'A']], actual: (new AppConfigManifest(config: $config, key: 'good'))->read());
		$this->assertSame(expected: [], actual: (new AppConfigManifest(config: $config, key: 'bad'))->read());
		$this->assertSame(expected: [], actual: (new AppConfigManifest(config: $config, key: 'absent'))->read());
	}//end testReadDecodesOrGivesEmpty()
}//end class
