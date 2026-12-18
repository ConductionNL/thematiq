<?php

/**
 * Unit tests for AppMenuPolicyBundle.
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
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuPolicyBundle;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Tests for the apps-menu policy bundle section.
 */
#[CoversClass(AppMenuPolicyBundle::class)]
#[UsesClass(AppMenuPolicy::class)]
class AppMenuPolicyBundleTest extends TestCase {

	/**
	 * An absent section leaves the policy; one that is not an object with the policy field is refused.
	 *
	 * @return void
	 */
	public function testAMalformedSectionIsRefused(): void {
		$bundle = new AppMenuPolicyBundle(config: $this->createMock(originalClassName: IConfig::class));
		$refused = ['errors' => ['"appMenu" must be an object with personalPolicy.'], 'value' => null];

		$this->assertSame(expected: ['errors' => [], 'value' => null], actual: $bundle->validateBundle(section: null));
		$this->assertSame(expected: $refused, actual: $bundle->validateBundle(section: 'nope'));
		$this->assertSame(expected: $refused, actual: $bundle->validateBundle(section: ['other' => []]));
	}//end testAMalformedSectionIsRefused()
}//end class
