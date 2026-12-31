<?php

/**
 * Unit tests for the shipped design system bundles DesignSystemService::getDesignSystem() returns.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/css-architecture/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignSystemService;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * The lasuite and cunningham bundles, read from the design-systems.json this app ships.
 */
class DesignSystemBundlesTest extends TestCase {

	/**
	 * A service reading the app's own manifest, on a server whose version is unknown (no version-scoped sheets).
	 *
	 * @return DesignSystemService The service.
	 */
	private function service(): DesignSystemService {
		$appManager = $this->createStub(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(dirname(__DIR__, 3));
		$config = $this->createStub(type: IConfig::class);
		$config->method('getSystemValueString')->willReturn('');

		return new DesignSystemService(appManager: $appManager, config: $config);
	}//end service()

	/**
	 * The lasuite system is five stylesheets in a fixed order, brand override included.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-la-suite-design-system-resolves
	 */
	public function testLasuiteResolvesToFiveStylesheetsInOrder(): void {
		$system = $this->service()->getDesignSystem(id: 'lasuite');

		$this->assertSame(
			expected: [
				'systems/lasuite/fonts',
				'systems/lasuite/defaults',
				'systems/lasuite/brand-override',
				'systems/lasuite/bridge',
				'systems/lasuite/element-overrides',
			],
			actual: $system['stylesheets']
		);
	}//end testLasuiteResolvesToFiveStylesheetsInOrder()

	/**
	 * The cunningham system shares lasuite's files and leaves out the brand override.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-cunningham-blue-base-design-system-resolves
	 */
	public function testCunninghamResolvesToFourSharedStylesheetsWithoutTheBrandOverride(): void {
		$system = $this->service()->getDesignSystem(id: 'cunningham');

		$this->assertSame(
			expected: [
				'systems/lasuite/fonts',
				'systems/lasuite/defaults',
				'systems/lasuite/bridge',
				'systems/lasuite/element-overrides',
			],
			actual: $system['stylesheets']
		);
		$this->assertNotContains(needle: 'systems/lasuite/brand-override', haystack: $system['stylesheets']);
	}//end testCunninghamResolvesToFourSharedStylesheetsWithoutTheBrandOverride()
}//end class
