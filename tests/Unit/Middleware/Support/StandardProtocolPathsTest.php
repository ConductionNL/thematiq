<?php

/**
 * Unit tests for StandardProtocolPaths.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Middleware\Support
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://conduction.nl
 *
 * @spec openspec/specs/api-contract/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Middleware\Support;

use OCA\Thematiq\Middleware\Support\StandardProtocolPaths;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the standard protocol paths.
 */
#[CoversClass(StandardProtocolPaths::class)]
class StandardProtocolPathsTest extends TestCase {

	/**
	 * A request path under the app root is made app-relative; an app-relative one keeps its leading slash.
	 *
	 * @return void
	 */
	public function testAppRelativeStripsTheAppRoot(): void {
		$this->assertSame(expected: '/api/metrics', actual: StandardProtocolPaths::appRelative(path: '/index.php/apps/thematiq/api/metrics'));
		$this->assertSame(expected: '/api/metrics', actual: StandardProtocolPaths::appRelative(path: 'api/metrics'));
	}//end testAppRelativeStripsTheAppRoot()

	/**
	 * A standard protocol path matches under the app root as well as app-relative.
	 *
	 * @return void
	 */
	public function testMatchesUnderTheAppRoot(): void {
		$this->assertTrue(condition: StandardProtocolPaths::matches(path: '/index.php/apps/thematiq/api/metrics'));
		$this->assertFalse(condition: StandardProtocolPaths::matches(path: '/index.php/apps/thematiq/api/settings'));
	}//end testMatchesUnderTheAppRoot()
}//end class
